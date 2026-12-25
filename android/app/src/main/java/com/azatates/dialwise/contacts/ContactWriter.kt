package com.azatates.dialwise.contacts

import android.accounts.Account
import android.content.ContentProviderOperation
import android.content.ContentUris
import android.content.Context
import android.provider.ContactsContract
import android.provider.ContactsContract.AggregationExceptions
import android.provider.ContactsContract.CommonDataKinds.Email
import android.provider.ContactsContract.CommonDataKinds.Event
import android.provider.ContactsContract.CommonDataKinds.Note
import android.provider.ContactsContract.CommonDataKinds.Organization
import android.provider.ContactsContract.CommonDataKinds.Phone
import android.provider.ContactsContract.CommonDataKinds.Photo
import android.provider.ContactsContract.CommonDataKinds.StructuredName
import android.provider.ContactsContract.CommonDataKinds.StructuredPostal
import android.provider.ContactsContract.CommonDataKinds.Website
import android.provider.ContactsContract.Contacts
import android.provider.ContactsContract.Data
import android.provider.ContactsContract.RawContacts

/** Birden çok değer alabilen bilgiler. */
enum class EntryKind(val mime: String, val column: String) {
    PHONE(Phone.CONTENT_ITEM_TYPE, Phone.NUMBER),
    EMAIL(Email.CONTENT_ITEM_TYPE, Email.ADDRESS),
    ADDRESS(StructuredPostal.CONTENT_ITEM_TYPE, StructuredPostal.FORMATTED_ADDRESS),
    WEBSITE(Website.CONTENT_ITEM_TYPE, Website.URL),
}

/** Formdaki bir satır. ids: değiştirilecek kayıtlar; yeni satırda boş. */
class EntryEdit(val kind: EntryKind, val ids: List<Long>, val entry: ContactEntry)

/** Düzenleme formu. photo null: değişmedi, boş dizi: kaldırıldı. */
class ContactEdit(
    val record: ContactRecord,
    val entries: List<EntryEdit>,
    val removed: List<Long>,
    val photo: ByteArray?,
)

/** Rehbere yazan her şey burada. Çağıran WRITE_CONTACTS iznini denetler; ana thread'de çağrılmaz. */
object ContactWriter {

    /** Tek seferde silinebilecek kişi sayısı. Ekran da aynı sınırı uygular (src/native/ContactEditor.ts). */
    const val MAX_DELETE = 3

    /** Rehber, tek işlemde en çok 500 adım ve yaklaşık 1 MB kabul ediyor. */
    private const val MAX_OPERATIONS = 400
    private const val MAX_PHOTO_BYTES = 400_000

    private class RawContact(val id: Long, val account: Account?)

    /** account null: telefonun varsayılan yeri. Yeni kişinin id'si. */
    fun insert(context: Context, record: ContactRecord, account: Account?): Long {
        val ops = ArrayList<ContentProviderOperation>()
        addInsert(ops, record, account)
        val raw = context.contentResolver.applyBatch(ContactsContract.AUTHORITY, ops)[0].uri
        return contactOf(context, ContentUris.parseId(checkNotNull(raw) { "The contact was not saved" }))
    }

    fun insertAll(context: Context, records: List<ContactRecord>, account: Account?): Int {
        var saved = 0
        val ops = ArrayList<ContentProviderOperation>()
        var waiting = 0
        var photoBytes = 0
        fun flush() {
            if (ops.isEmpty()) return
            context.contentResolver.applyBatch(ContactsContract.AUTHORITY, ops)
            saved += waiting
            ops.clear()
            waiting = 0
            photoBytes = 0
        }
        for (record in records) {
            val size = record.photo?.size ?: 0
            if (photoBytes + size > MAX_PHOTO_BYTES) flush()
            // Çok büyük fotoğraf kişinin kendisini kaybettirmesin.
            addInsert(ops, if (size > MAX_PHOTO_BYTES) record.copy(photo = null) else record, account)
            waiting++
            photoBytes += if (size > MAX_PHOTO_BYTES) 0 else size
            if (ops.size >= MAX_OPERATIONS) flush()
        }
        flush()
        return saved
    }

    private fun addInsert(ops: ArrayList<ContentProviderOperation>, record: ContactRecord, account: Account?) {
        val raw = ops.size
        ops.add(
            ContentProviderOperation.newInsert(RawContacts.CONTENT_URI).apply {
                if (account != null) {
                    withValue(RawContacts.ACCOUNT_TYPE, account.type)
                    withValue(RawContacts.ACCOUNT_NAME, account.name)
                } else {
                    // Sütunlar hiç verilmezse kişi varsayılan yere kaydedilir.
                    withValue(RawContacts.AGGREGATION_MODE, RawContacts.AGGREGATION_MODE_DEFAULT)
                }
            }.build(),
        )
        fun data(mime: String, vararg values: Pair<String, Any?>) {
            val op = ContentProviderOperation.newInsert(Data.CONTENT_URI)
                .withValueBackReference(Data.RAW_CONTACT_ID, raw).withValue(Data.MIMETYPE, mime)
            values.forEach { (key, value) -> op.withValue(key, value) }
            ops.add(op.build())
        }
        if (record.name.isNotBlank()) {
            data(StructuredName.CONTENT_ITEM_TYPE, StructuredName.DISPLAY_NAME to record.name)
        }
        val lists = mapOf(
            EntryKind.PHONE to record.phones,
            EntryKind.EMAIL to record.emails,
            EntryKind.ADDRESS to record.addresses,
            EntryKind.WEBSITE to record.websites,
        )
        lists.forEach { (kind, entries) ->
            entries.forEach { data(kind.mime, kind.column to it.value, Data.DATA2 to it.type, Data.DATA3 to it.label) }
        }
        if (record.company.isNotBlank() || record.title.isNotBlank()) {
            data(
                Organization.CONTENT_ITEM_TYPE,
                Organization.COMPANY to record.company,
                Organization.TITLE to record.title,
                Organization.TYPE to Organization.TYPE_WORK,
            )
        }
        if (record.birthday.isNotEmpty()) {
            data(Event.CONTENT_ITEM_TYPE, Event.START_DATE to record.birthday, Event.TYPE to Event.TYPE_BIRTHDAY)
        }
        if (record.note.isNotBlank()) data(Note.CONTENT_ITEM_TYPE, Note.NOTE to record.note)
        record.photo?.let { data(Photo.CONTENT_ITEM_TYPE, Photo.PHOTO to it) }
    }

    /**
     * Var olan kişiyi değiştirir. Kişi birden çok hesapta duruyorsa her satır kendi kaydında güncellenir,
     * yeni satırlar ilk yazılabilir kayda eklenir. Yazılabilir kaydı yoksa yeni bir kayıt açılıp kişiye bağlanır.
     */
    fun update(context: Context, id: Long, edit: ContactEdit): Long {
        val resolver = context.contentResolver
        val raws = writableRaws(context, id)
        val all = rawIds(context, id)
        check(all.isNotEmpty()) { "Contact not found" }
        if (raws.isEmpty()) {
            val phones = edit.entries.filter { it.ids.isEmpty() }
            fun added(kind: EntryKind) = phones.filter { it.kind == kind }.map { it.entry }
            val record = edit.record.copy(
                phones = added(EntryKind.PHONE),
                emails = added(EntryKind.EMAIL),
                addresses = added(EntryKind.ADDRESS),
                websites = added(EntryKind.WEBSITE),
                photo = edit.photo?.takeIf { it.isNotEmpty() },
            )
            val ops = ArrayList<ContentProviderOperation>()
            addInsert(ops, record, null)
            all.forEach { ops.add(together(it).withValueBackReference(AggregationExceptions.RAW_CONTACT_ID2, 0).build()) }
            val raw = resolver.applyBatch(ContactsContract.AUTHORITY, ops)[0].uri
            return contactOf(context, ContentUris.parseId(checkNotNull(raw)))
        }

        val ops = ArrayList<ContentProviderOperation>()
        val main = raws.first().id
        val allowed = raws.map { it.id }.toSet()
        val rows = rows(context, allowed)
        fun insert(mime: String, vararg values: Pair<String, Any?>) {
            val op = ContentProviderOperation.newInsert(Data.CONTENT_URI)
                .withValue(Data.RAW_CONTACT_ID, main).withValue(Data.MIMETYPE, mime)
            values.forEach { (key, value) -> op.withValue(key, value) }
            ops.add(op.build())
        }
        fun update(row: Long, vararg values: Pair<String, Any?>) {
            val op = ContentProviderOperation.newUpdate(ContentUris.withAppendedId(Data.CONTENT_URI, row))
            values.forEach { (key, value) -> op.withValue(key, value) }
            ops.add(op.build())
        }
        fun delete(row: Long) =
            ops.add(ContentProviderOperation.newDelete(ContentUris.withAppendedId(Data.CONTENT_URI, row)).build())

        /** Tek değerli bilgi: boşaldıysa silinir, değiştiyse güncellenir, yoksa eklenir. */
        fun single(
            mime: String,
            vararg values: Pair<String, String>,
            extra: Pair<String, Any?>? = null,
            everywhere: Boolean = false,
            read: (String) -> String = { it },
            matches: (Row) -> Boolean = { true },
        ) {
            // Formda ilk kayıttaki değer gösterilir; diğer hesaptaki farklı not veya şirket görülmeden değiştirilmez.
            val found = rows.filter { it.mime == mime && matches(it) }.let { if (everywhere) it else it.take(1) }
            val empty = values.all { it.second.isBlank() }
            val same = found.isNotEmpty() && values.all { (key, value) -> read(found.first().values[key].orEmpty()) == value }
            when {
                same || (empty && found.isEmpty()) -> Unit
                empty -> found.forEach { delete(it.id) }
                found.isEmpty() -> insert(mime, *values, *listOfNotNull(extra).toTypedArray())
                else -> found.forEach { update(it.id, *values) }
            }
        }

        val record = edit.record
        // Görünen ad kayıtlardan birinden gelir; hepsi aynı olursa hangisinin seçildiği önemsizdir.
        single(StructuredName.CONTENT_ITEM_TYPE, StructuredName.DISPLAY_NAME to record.name, everywhere = true)
        single(
            Organization.CONTENT_ITEM_TYPE,
            Organization.COMPANY to record.company,
            Organization.TITLE to record.title,
            extra = Organization.TYPE to Organization.TYPE_WORK,
        )
        single(Note.CONTENT_ITEM_TYPE, Note.NOTE to record.note)
        single(
            Event.CONTENT_ITEM_TYPE,
            Event.START_DATE to record.birthday,
            extra = Event.TYPE to Event.TYPE_BIRTHDAY,
            // Okunamayan biçimdeki tarih formda boş görünür; kullanıcı yenisini yazmadıkça silinmez.
            read = VCardParser::birthday,
            matches = { it.values[Event.TYPE] == Event.TYPE_BIRTHDAY.toString() },
        )

        val known = rows.associateBy { it.id }
        for (item in edit.entries) {
            val entry = item.entry
            val values = arrayOf<Pair<String, Any?>>(
                item.kind.column to entry.value,
                Data.DATA2 to entry.type,
                Data.DATA3 to entry.label.ifEmpty { null },
            )
            if (item.ids.isEmpty()) {
                insert(item.kind.mime, *values)
                continue
            }
            for (row in item.ids.mapNotNull(known::get).filter { it.mime == item.kind.mime }) {
                val same = row.values[item.kind.column] == entry.value &&
                    row.values[Data.DATA2] == entry.type.toString() && row.values[Data.DATA3].orEmpty() == entry.label
                if (!same) update(row.id, *values)
            }
        }
        // Yalnızca bu kişinin yazılabilir satırları silinir.
        edit.removed.filter { it in known }.forEach(::delete)

        edit.photo?.let { photo ->
            val found = rows.filter { it.mime == Photo.CONTENT_ITEM_TYPE }
            when {
                photo.isEmpty() -> found.forEach { delete(it.id) }
                found.isEmpty() -> insert(Photo.CONTENT_ITEM_TYPE, Photo.PHOTO to photo)
                else -> found.forEach { update(it.id, Photo.PHOTO to photo) }
            }
        }
        if (ops.isNotEmpty()) resolver.applyBatch(ContactsContract.AUTHORITY, ops)
        // Değişiklikten sonra sistem kişiyi başka biriyle eşleyip id'sini değiştirebilir.
        return contactOf(context, main)
    }

    fun delete(context: Context, ids: List<Long>): Int {
        require(ids.size in 1..MAX_DELETE) { "At most $MAX_DELETE contacts can be deleted at once" }
        return ids.sumOf { id ->
            val key = ContactLookup.keyOf(context, id) ?: return@sumOf 0
            context.contentResolver.delete(Contacts.getLookupUri(id, key), null, null).coerceAtMost(1)
        }
    }

    /** Kişileri tek kişide toplar. Kayıtlar silinmez, birbirine bağlanır. */
    fun merge(context: Context, ids: List<Long>): Long {
        require(ids.size >= 2) { "At least two contacts are needed" }
        val raws = ids.flatMap { rawIds(context, it) }.distinct()
        val ops = ArrayList<ContentProviderOperation>()
        for (i in raws.indices) {
            for (j in i + 1 until raws.size) {
                ops.add(together(raws[i]).withValue(AggregationExceptions.RAW_CONTACT_ID2, raws[j]).build())
            }
        }
        ops.chunked(MAX_OPERATIONS).forEach { context.contentResolver.applyBatch(ContactsContract.AUTHORITY, ArrayList(it)) }
        return contactOf(context, raws.first())
    }

    private fun together(raw: Long) = ContentProviderOperation.newUpdate(AggregationExceptions.CONTENT_URI)
        .withValue(AggregationExceptions.TYPE, AggregationExceptions.TYPE_KEEP_TOGETHER)
        .withValue(AggregationExceptions.RAW_CONTACT_ID1, raw)

    // ---- Kayıtlar ----

    class Row(val id: Long, val mime: String, val values: Map<String, String?>)

    private val VALUE_COLUMNS = arrayOf(Data.DATA1, Data.DATA2, Data.DATA3, Data.DATA4)

    private fun rows(context: Context, raws: Set<Long>): List<Row> {
        val rows = ArrayList<Row>()
        context.contentResolver.query(
            Data.CONTENT_URI,
            arrayOf(Data._ID, Data.MIMETYPE, *VALUE_COLUMNS),
            "${Data.RAW_CONTACT_ID} IN (${raws.joinToString(",")})",
            null,
            Data._ID,
        )?.use { c ->
            while (c.moveToNext()) {
                val mime = c.getString(1) ?: continue
                // Fotoğrafın sütunları metin değildir.
                val values = if (mime == Photo.CONTENT_ITEM_TYPE) {
                    emptyMap()
                } else {
                    VALUE_COLUMNS.withIndex().associate { (i, name) -> name to c.getString(i + 2) }
                }
                rows.add(Row(c.getLong(0), mime, values))
            }
        }
        return rows
    }

    private fun raws(context: Context, id: Long): List<Pair<RawContact, Boolean>> {
        val writable = ContactAccounts.writable()
        val found = ArrayList<Pair<RawContact, Boolean>>()
        context.contentResolver.query(
            RawContacts.CONTENT_URI,
            arrayOf(
                RawContacts._ID,
                RawContacts.ACCOUNT_TYPE,
                RawContacts.ACCOUNT_NAME,
                RawContacts.RAW_CONTACT_IS_READ_ONLY,
            ),
            "${RawContacts.CONTACT_ID} = ? AND ${RawContacts.DELETED} = 0",
            arrayOf(id.toString()),
            RawContacts._ID,
        )?.use { c ->
            while (c.moveToNext()) {
                val type = c.getString(1)
                val name = c.getString(2)
                val account = if (type != null && name != null) Account(name, type) else null
                found.add(RawContact(c.getLong(0), account) to (c.getInt(3) == 0 && writable(type)))
            }
        }
        return found
    }

    private fun writableRaws(context: Context, id: Long) = raws(context, id).filter { it.second }.map { it.first }

    private fun rawIds(context: Context, id: Long) = raws(context, id).map { it.first.id }

    /** Değiştirilebilir kayıtlar ve hesapları. */
    fun writableAccounts(context: Context, id: Long): Map<Long, Account?> =
        writableRaws(context, id).associate { it.id to it.account }

    private fun contactOf(context: Context, raw: Long): Long = context.contentResolver.query(
        ContentUris.withAppendedId(RawContacts.CONTENT_URI, raw),
        arrayOf(RawContacts.CONTACT_ID),
        null,
        null,
        null,
    )?.use { if (it.moveToFirst()) it.getLong(0) else 0L } ?: 0L
}
