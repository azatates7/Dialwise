package com.azatates.dialwise.contacts

import android.content.ContentUris
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.media.RingtoneManager
import android.net.Uri
import android.provider.ContactsContract.CommonDataKinds.Event
import android.provider.ContactsContract.CommonDataKinds.Email
import android.provider.ContactsContract.CommonDataKinds.GroupMembership
import android.provider.ContactsContract.CommonDataKinds.Note
import android.provider.ContactsContract.CommonDataKinds.Organization
import android.provider.ContactsContract.CommonDataKinds.Phone
import android.provider.ContactsContract.CommonDataKinds.Photo
import android.provider.ContactsContract.CommonDataKinds.StructuredPostal
import android.provider.ContactsContract.Contacts
import android.provider.ContactsContract.Data
import android.telephony.PhoneNumberUtils
import com.azatates.dialwise.AppLanguage
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.WritableMap

/** Kişinin sayfasında ve düzenleme formunda gösterilen her şey. */
object ContactReader {

    private class Field(val value: String, val type: Int, val label: String) {
        val ids = ArrayList<Long>()
    }

    fun label(context: Context, kind: EntryKind, type: Int, custom: String?): String {
        val resources = AppLanguage.localized(context).resources
        return when (kind) {
            EntryKind.PHONE -> Phone.getTypeLabel(resources, type, custom)
            EntryKind.EMAIL -> Email.getTypeLabel(resources, type, custom)
            EntryKind.ADDRESS -> StructuredPostal.getTypeLabel(resources, type, custom)
            EntryKind.WEBSITE -> custom.orEmpty()
        }.toString()
    }

    fun card(context: Context, id: Long): WritableMap? {
        val resolver = context.contentResolver
        val card = Arguments.createMap()
        resolver.query(
            ContentUris.withAppendedId(Contacts.CONTENT_URI, id),
            arrayOf(Contacts.DISPLAY_NAME_PRIMARY, Contacts.PHOTO_URI, Contacts.STARRED, Contacts.CUSTOM_RINGTONE),
            null,
            null,
            null,
        )?.use { c ->
            if (!c.moveToFirst()) return null
            card.putDouble("id", id.toDouble())
            card.putString("name", c.getString(0).orEmpty())
            card.putString("photo", c.getString(1).orEmpty())
            card.putBoolean("starred", c.getInt(2) != 0)
            card.putString("ringtone", ringtoneTitle(context, c.getString(3)))
        } ?: return null

        val writable = ContactWriter.writableAccounts(context, id)
        val fields = EntryKind.entries.associateWith { LinkedHashMap<String, Field>() }
        val single = HashMap<String, String>()
        val groups = HashSet<Long>()
        val links = ArrayList<WritableMap>()
        resolver.query(
            Data.CONTENT_URI,
            arrayOf(Data._ID, Data.RAW_CONTACT_ID, Data.MIMETYPE, Data.DATA1, Data.DATA2, Data.DATA3, Data.DATA4),
            "${Data.CONTACT_ID} = ? AND ${Data.MIMETYPE} != ?",
            arrayOf(id.toString(), Photo.CONTENT_ITEM_TYPE),
            "${Data.IS_SUPER_PRIMARY} DESC, ${Data._ID}",
        )?.use { c ->
            while (c.moveToNext()) {
                val row = c.getLong(0)
                val editable = c.getLong(1) in writable
                val mime = c.getString(2) ?: continue
                val value = c.getString(3).orEmpty()
                val kind = EntryKind.entries.firstOrNull { it.mime == mime }
                when {
                    kind != null -> if (value.isNotBlank()) {
                        val type = c.getInt(4)
                        val custom = c.getString(5)
                        val key = if (kind == EntryKind.PHONE) PhoneNumberUtils.normalizeNumber(value).ifEmpty { value } else value
                        val field = fields.getValue(kind).getOrPut(key) { Field(value, type, label(context, kind, type, custom)) }
                        // Aynı numaranın farklı yazılmış hâli ayrı satır sayılmaz ama düzenleme ikisini de değiştirir.
                        if (editable) field.ids.add(row)
                    }
                    mime == GroupMembership.CONTENT_ITEM_TYPE -> value.toLongOrNull()?.let(groups::add)
                    mime == Organization.CONTENT_ITEM_TYPE -> if (editable) {
                        single.putIfAbsent("company", value)
                        single.putIfAbsent("title", c.getString(6).orEmpty())
                    }
                    mime == Note.CONTENT_ITEM_TYPE -> if (editable) single.putIfAbsent("note", value)
                    mime == Event.CONTENT_ITEM_TYPE ->
                        if (c.getInt(4) == Event.TYPE_BIRTHDAY) single.putIfAbsent("birthday", VCardParser.birthday(value))
                    !mime.startsWith("vnd.android.cursor.item/vnd.") -> Unit
                    else -> link(context, row, mime, c.getString(5) ?: value)?.let(links::add)
                }
            }
        }

        fun list(kind: EntryKind) = Arguments.createArray().apply {
            fields.getValue(kind).values.forEach { field ->
                pushMap(
                    Arguments.createMap().apply {
                        putArray("ids", Arguments.createArray().apply { field.ids.forEach { pushDouble(it.toDouble()) } })
                        putString("value", field.value)
                        putInt("type", field.type)
                        putString("label", field.label)
                        putBoolean("readOnly", field.ids.isEmpty())
                    },
                )
            }
        }
        card.putArray("phones", list(EntryKind.PHONE))
        card.putArray("emails", list(EntryKind.EMAIL))
        card.putArray("addresses", list(EntryKind.ADDRESS))
        card.putArray("websites", list(EntryKind.WEBSITE))
        listOf("company", "title", "birthday", "note").forEach { card.putString(it, single[it].orEmpty()) }
        val titles = if (groups.isEmpty()) emptyList() else ContactGroups.list(context).filter { id in it.members }.map { it.title }
        card.putArray("groups", Arguments.createArray().apply { titles.forEach(::pushString) })
        val names = writable.values.map { it?.name.orEmpty() }.distinct()
        card.putArray("accounts", Arguments.createArray().apply { names.forEach(::pushString) })
        card.putArray("links", Arguments.createArray().apply { links.distinctBy { it.getString("app") + it.getString("label") }.forEach(::pushMap) })
        return card
    }

    // ---- Diğer uygulamalar ----

    fun linkIntent(id: Long, mime: String): Intent =
        Intent(Intent.ACTION_VIEW).setDataAndType(ContentUris.withAppendedId(Data.CONTENT_URI, id), mime)

    /** Satırı açabilen uygulama yoksa null. */
    private fun link(context: Context, id: Long, mime: String, label: String): WritableMap? {
        val packages = context.packageManager
        val target = packages.resolveActivity(linkIntent(id, mime), PackageManager.MATCH_DEFAULT_ONLY)?.activityInfo
            ?: return null
        if (target.packageName == "android") return null
        return Arguments.createMap().apply {
            putDouble("id", id.toDouble())
            putString("app", target.applicationInfo.loadLabel(packages).toString())
            putString("label", label)
        }
    }

    private fun ringtoneTitle(context: Context, uri: String?): String {
        if (uri.isNullOrEmpty()) return ""
        return runCatching { RingtoneManager.getRingtone(context, Uri.parse(uri))?.getTitle(context) }.getOrNull() ?: uri
    }
}
