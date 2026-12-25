package com.azatates.dialwise.modules

import android.Manifest
import android.content.ContentUris
import android.content.ContentValues
import android.content.pm.PackageManager
import android.database.ContentObserver
import android.os.Handler
import android.os.Looper
import android.provider.ContactsContract
import android.provider.ContactsContract.CommonDataKinds.Phone
import android.provider.ContactsContract.Contacts
import android.telephony.PhoneNumberUtils
import androidx.core.content.ContextCompat
import com.azatates.dialwise.AppLanguage
import com.azatates.dialwise.contacts.ContactLookup
import com.azatates.dialwise.specs.NativeContactsSpec
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReadableMap
import com.facebook.react.bridge.WritableMap
import java.text.Collator
import java.util.Locale
import java.util.concurrent.Executors

/**
 * Sistem rehberini okur ve favori yıldızını değiştirir. Ekleme, düzenleme ve silme ContactEditorModule'dedir.
 * Liste bir kez okunup sıralanır, JS'e sayfa sayfa verilir; rehber değişince yeniden okunur.
 */
class ContactsModule(reactContext: ReactApplicationContext) : NativeContactsSpec(reactContext) {

    private data class Row(val id: Long, val name: String, val starred: Boolean, val photo: String)
    private data class PhoneRow(val contactId: Long, val number: String, val type: Int, val customLabel: String?)

    private val executor = Executors.newSingleThreadExecutor()
    private val handler = Handler(Looper.getMainLooper())
    private val resolver get() = reactApplicationContext.contentResolver
    private var observing = false

    @Volatile private var contacts: List<Row>? = null
    @Volatile private var contactsTurkish = false
    @Volatile private var phones: List<PhoneRow>? = null

    private val notifyChanged = Runnable { emitOnContactsChanged() }

    private val observer = object : ContentObserver(handler) {
        override fun onChange(selfChange: Boolean) {
            contacts = null
            phones = null
            // Eşitleme sırasında art arda gelen değişiklikler tek olayda toplanır.
            handler.removeCallbacks(notifyChanged)
            handler.postDelayed(notifyChanged, CHANGE_DELAY_MS)
        }
    }

    override fun invalidate() {
        synchronized(this) {
            if (observing) resolver.unregisterContentObserver(observer)
            observing = false
        }
        handler.removeCallbacks(notifyChanged)
        executor.shutdown()
        super.invalidate()
    }

    override fun list(page: ReadableMap, promise: Promise) = read(promise) {
        val turkish = AppLanguage.isTurkish(reactApplicationContext)
        val all = contacts?.takeIf { contactsTurkish == turkish }
            ?: readContacts(turkish).also {
                contacts = it
                contactsTurkish = turkish
            }
        Arguments.createArray().apply { all.page(page).forEach { pushMap(it.toMap()) } }
    }

    override fun listPhones(page: ReadableMap, promise: Promise) = read(promise) {
        val all = phones ?: readPhones().also { phones = it }
        val resources = AppLanguage.localized(reactApplicationContext).resources
        Arguments.createArray().apply {
            all.page(page).forEach { row ->
                pushMap(
                    Arguments.createMap().apply {
                        putDouble("contactId", row.contactId.toDouble())
                        putString("number", row.number)
                        putString("label", Phone.getTypeLabel(resources, row.type, row.customLabel).toString())
                    },
                )
            }
        }
    }

    override fun getById(id: Double, promise: Promise) = read(promise) { readDetail(id.toLong()) }

    override fun findByNumber(number: String, promise: Promise) = read(promise) {
        (ContactLookup.find(reactApplicationContext, number)?.id ?: 0L).toDouble()
    }

    override fun idOfKey(key: String, promise: Promise) = read(promise) {
        (ContactLookup.idOf(reactApplicationContext, key) ?: 0L).toDouble()
    }

    override fun setStarred(id: Double, starred: Boolean, promise: Promise) =
        withPermission(Manifest.permission.WRITE_CONTACTS, promise) {
            val changed = resolver.update(
                ContentUris.withAppendedId(Contacts.CONTENT_URI, id.toLong()),
                ContentValues().apply { put(Contacts.STARRED, if (starred) 1 else 0) },
                null,
                null,
            )
            // Kişi bu arada silinmiş veya başka bir kişiyle birleştirilmiş olabilir.
            check(changed > 0) { "Contact not found" }
            contacts = null
            null
        }

    // ---- Okuma ----

    private fun read(promise: Promise, block: () -> Any?) =
        withPermission(Manifest.permission.READ_CONTACTS, promise) {
            observe()
            block()
        }

    private fun withPermission(permission: String, promise: Promise, block: () -> Any?) {
        if (ContextCompat.checkSelfPermission(reactApplicationContext, permission) != PackageManager.PERMISSION_GRANTED) {
            promise.reject("E_PERMISSION", "$permission is not granted")
            return
        }
        executor.execute {
            try {
                promise.resolve(block())
            } catch (e: Exception) {
                promise.reject("E_CONTACTS", e.message, e)
            }
        }
    }

    /** Gözlemci izin verilmeden kaydedilemediği için ilk okumada kaydedilir. */
    @Synchronized
    private fun observe() {
        if (observing) return
        resolver.registerContentObserver(ContactsContract.AUTHORITY_URI, true, observer)
        observing = true
    }

    private fun readContacts(turkish: Boolean): List<Row> {
        val rows = ArrayList<Row>()
        resolver.query(Contacts.CONTENT_URI, CONTACT_COLUMNS, null, null, null)?.use { c ->
            while (c.moveToNext()) {
                val name = c.getString(1)
                if (!name.isNullOrBlank()) {
                    rows.add(Row(c.getLong(0), name, c.getInt(2) != 0, c.getString(3).orEmpty()))
                }
            }
        }
        // Türkçede Ç, C'den sonra gelir; I ve İ ayrı harflerdir.
        val collator = Collator.getInstance(if (turkish) Locale("tr") else Locale.ENGLISH)
        return rows.map { collator.getCollationKey(it.name) to it }.sortedBy { it.first }.map { it.second }
    }

    private fun readPhones(): List<PhoneRow> {
        val rows = ArrayList<PhoneRow>()
        val seen = HashSet<String>()
        resolver.query(Phone.CONTENT_URI, PHONE_COLUMNS, null, null, null)?.use { c ->
            while (c.moveToNext()) {
                val number = c.getString(1) ?: continue
                // Mesajlaşma uygulamaları aynı numarayı kişiye ikinci kez ekleyebiliyor.
                if (seen.add("${c.getLong(0)}|${comparable(number, c.getString(2))}")) {
                    rows.add(PhoneRow(c.getLong(0), number, c.getInt(3), c.getString(4)))
                }
            }
        }
        return rows
    }

    private fun readDetail(id: Long): WritableMap? {
        val row = resolver.query(ContentUris.withAppendedId(Contacts.CONTENT_URI, id), CONTACT_COLUMNS, null, null, null)
            ?.use { c ->
                if (!c.moveToFirst()) return null
                Row(id, c.getString(1).orEmpty(), c.getInt(2) != 0, c.getString(3).orEmpty())
            } ?: return null

        val numbers = Arguments.createArray()
        val resources = AppLanguage.localized(reactApplicationContext).resources
        val seen = HashSet<String>()
        resolver.query(
            Phone.CONTENT_URI,
            PHONE_COLUMNS,
            "${Phone.CONTACT_ID} = ?",
            arrayOf(id.toString()),
            "${Phone.IS_SUPER_PRIMARY} DESC, ${Phone._ID}",
        )?.use { c ->
            while (c.moveToNext()) {
                val number = c.getString(1) ?: continue
                if (!seen.add(comparable(number, c.getString(2)))) continue
                val label = Phone.getTypeLabel(resources, c.getInt(3), c.getString(4))
                numbers.pushMap(
                    Arguments.createMap().apply {
                        putString("number", number)
                        putString("label", label.toString())
                    },
                )
            }
        }
        return row.toMap().apply { putArray("numbers", numbers) }
    }

    // ---- Yardımcılar ----

    private fun comparable(number: String, normalized: String?): String =
        normalized ?: PhoneNumberUtils.normalizeNumber(number)

    private fun <T> List<T>.page(page: ReadableMap): List<T> {
        val from = page.getInt("offset").coerceIn(0, size)
        return subList(from, (from + page.getInt("limit").coerceIn(1, MAX_LIMIT)).coerceAtMost(size))
    }

    private fun Row.toMap(): WritableMap = Arguments.createMap().apply {
        putDouble("id", id.toDouble())
        putString("name", name)
        putBoolean("starred", starred)
        putString("photo", photo)
    }

    companion object {
        const val NAME = NativeContactsSpec.NAME
        private const val MAX_LIMIT = 500
        private const val CHANGE_DELAY_MS = 500L

        private val CONTACT_COLUMNS = arrayOf(
            Contacts._ID,
            Contacts.DISPLAY_NAME_PRIMARY,
            Contacts.STARRED,
            Contacts.PHOTO_THUMBNAIL_URI,
        )
        private val PHONE_COLUMNS = arrayOf(
            Phone.CONTACT_ID,
            Phone.NUMBER,
            Phone.NORMALIZED_NUMBER,
            Phone.TYPE,
            Phone.LABEL,
        )
    }
}
