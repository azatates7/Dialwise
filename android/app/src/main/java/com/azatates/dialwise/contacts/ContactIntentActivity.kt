package com.azatates.dialwise.contacts

import android.app.Activity
import android.content.Intent
import android.os.Bundle
import android.provider.ContactsContract.CommonDataKinds.Phone
import android.provider.ContactsContract.Contacts
import android.provider.ContactsContract.Intents.Insert
import android.provider.ContactsContract.RawContacts
import android.util.Log
import com.azatates.dialwise.transfer.ImportFile
import java.util.concurrent.Executors

/**
 * Başka uygulamalardan gelen istekler: kişi göster, düzenle, ekle, .vcf aç. Ekranı yoktur; isteği uygulamanın
 * kendi adresine çevirip kapanır. Hiçbir şey kendiliğinden kaydedilmez, form dolu açılır.
 */
class ContactIntentActivity : Activity() {

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val intent = intent
        val app = applicationContext
        EXECUTOR.execute {
            val target = try {
                target(intent)
            } catch (e: Exception) {
                Log.w("ContactIntentActivity", "Could not handle the request", e)
                null
            }
            runOnUiThread {
                target?.let { startActivity(ContactLinks.intent(app, it)) }
                finish()
            }
        }
    }

    private fun target(intent: Intent) = when (intent.action) {
        Intent.ACTION_INSERT -> ContactLinks.create(fields(intent))
        Intent.ACTION_INSERT_OR_EDIT -> ContactLinks.attach(fields(intent))
        Intent.ACTION_EDIT -> contactId(intent)?.let { ContactLinks.edit(it, fields(intent)) }
        Intent.ACTION_VIEW, Intent.ACTION_SEND -> if (intent.type in CARD_TYPES) {
            val uri = intent.data ?: @Suppress("DEPRECATION") intent.getParcelableExtra(Intent.EXTRA_STREAM)
            // Yalnızca paylaşılan içerik: dosya yolu verilip uygulamanın özel dosyaları okutulamasın.
            require(uri?.scheme == "content") { "No file" }
            ImportFile.copy(this, uri!!)
            ContactLinks.import()
        } else {
            contactId(intent)?.let(ContactLinks::contact)
        }
        else -> null
    }

    private fun fields(intent: Intent): Map<String, String> = listOf(
        "name" to Insert.NAME,
        "phone" to Insert.PHONE,
        "email" to Insert.EMAIL,
        "company" to Insert.COMPANY,
        "title" to Insert.JOB_TITLE,
        "note" to Insert.NOTES,
        "address" to Insert.POSTAL,
    ).mapNotNull { (key, extra) ->
        intent.extras?.getCharSequence(extra)?.toString()?.takeIf { it.isNotBlank() }?.let { key to it.take(MAX_LENGTH) }
    }.toMap()

    /** Kişi, ham kayıt veya numara adresinden kişi id'si. */
    private fun contactId(intent: Intent): Long? {
        val uri = intent.data ?: return null
        val column = when (contentResolver.getType(uri)) {
            Contacts.CONTENT_ITEM_TYPE -> Contacts._ID
            RawContacts.CONTENT_ITEM_TYPE -> RawContacts.CONTACT_ID
            Phone.CONTENT_ITEM_TYPE -> Phone.CONTACT_ID
            else -> return null
        }
        return contentResolver.query(uri, arrayOf(column), null, null, null)
            ?.use { if (it.moveToFirst()) it.getLong(0) else null }
    }

    private companion object {
        val EXECUTOR = Executors.newSingleThreadExecutor()
        val CARD_TYPES = setOf("text/x-vcard", "text/vcard", "text/directory")
        const val MAX_LENGTH = 1000
    }
}
