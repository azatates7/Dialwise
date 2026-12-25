package com.azatates.dialwise.contacts

import android.Manifest
import android.content.ContentUris
import android.content.Context
import android.content.pm.PackageManager
import android.net.Uri
import android.provider.ContactsContract.Contacts
import android.provider.ContactsContract.PhoneLookup
import androidx.core.content.ContextCompat

data class ContactMatch(
    val id: Long,
    val name: String,
    val lookupKey: String,
    /** Aranan numaranın türü ve kişinin kendi yazdığı tür adı. */
    val phoneType: Int,
    val phoneLabel: String,
    /** Küçük fotoğrafın adresi; yoksa boş. */
    val photo: String,
)

/** Numaradan kişi bulma. Veritabanı sorgusu yapar; ana thread'de çağrılmaz. */
object ContactLookup {

    private val COLUMNS = arrayOf(
        PhoneLookup.CONTACT_ID,
        PhoneLookup.DISPLAY_NAME,
        PhoneLookup.LOOKUP_KEY,
        PhoneLookup.TYPE,
        PhoneLookup.LABEL,
        PhoneLookup.PHOTO_URI,
    )

    /** Kişinin kalıcı anahtarı. id, eşitleme ve birleştirmede değişebilir. */
    fun keyOf(context: Context, id: Long): String? = context.contentResolver
        .query(ContentUris.withAppendedId(Contacts.CONTENT_URI, id), arrayOf(Contacts.LOOKUP_KEY), null, null, null)
        ?.use { if (it.moveToFirst()) it.getString(0) else null }

    /** Anahtarın gösterdiği kişinin güncel id'si; kişi silinmişse null. */
    fun idOf(context: Context, key: String): Long? {
        val uri = Contacts.lookupContact(
            context.contentResolver,
            Uri.withAppendedPath(Contacts.CONTENT_LOOKUP_URI, key),
        ) ?: return null
        return ContentUris.parseId(uri)
    }

    fun find(context: Context, number: String): ContactMatch? {
        if (number.isEmpty() ||
            ContextCompat.checkSelfPermission(context, Manifest.permission.READ_CONTACTS) !=
            PackageManager.PERMISSION_GRANTED
        ) {
            return null
        }
        val uri = Uri.withAppendedPath(PhoneLookup.CONTENT_FILTER_URI, Uri.encode(number))
        return context.contentResolver
            .query(uri, COLUMNS, null, null, null)
            ?.use {
                if (it.moveToFirst()) {
                    ContactMatch(
                        id = it.getLong(0),
                        name = it.getString(1).orEmpty(),
                        lookupKey = it.getString(2).orEmpty(),
                        phoneType = it.getInt(3),
                        phoneLabel = it.getString(4).orEmpty(),
                        photo = it.getString(5).orEmpty(),
                    )
                } else {
                    null
                }
            }
    }
}
