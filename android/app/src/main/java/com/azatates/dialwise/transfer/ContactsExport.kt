package com.azatates.dialwise.transfer

import android.content.Context
import android.net.Uri
import android.provider.ContactsContract.CommonDataKinds.Phone
import android.provider.ContactsContract.Contacts
import android.telephony.PhoneNumberUtils
import java.io.ByteArrayOutputStream

/** Rehberin dosyaya yazılacak hâli. */
object ContactsExport {

    class Export(val content: ByteArray, val count: Int)

    /** Tek seferde istenen kişi sayısı; anahtarlar adrese yazıldığı için sınırlıdır. */
    private const val BATCH = 50
    private val CARD_START = Regex("(?m)^BEGIN:VCARD", RegexOption.IGNORE_CASE)

    /** Tüm kişiler vCard olarak. Kartları sistemin rehberi üretir. */
    fun cards(context: Context): Export {
        val keys = ArrayList<String>()
        context.contentResolver.query(Contacts.CONTENT_URI, arrayOf(Contacts.LOOKUP_KEY), null, null, null)?.use { c ->
            while (c.moveToNext()) c.getString(0)?.let(keys::add)
        }
        return cards(context, keys)
    }

    fun cards(context: Context, keys: List<String>): Export {
        val out = ByteArrayOutputStream()
        var count = 0
        keys.chunked(BATCH).forEach { batch ->
            val uri = Uri.withAppendedPath(Contacts.CONTENT_MULTI_VCARD_URI, Uri.encode(batch.joinToString(":")))
            val cards = checkNotNull(context.contentResolver.openAssetFileDescriptor(uri, "r")) { "No vCard data" }
                .use { fd -> fd.createInputStream().use { it.readBytes() } }
            val found = CARD_START.findAll(cards.toString(Charsets.ISO_8859_1)).count()
            // Eksik bir dosya tam yedek sanılmasın.
            check(found > 0) { "The contacts provider returned no cards" }
            count += found
            out.write(cards)
        }
        return Export(out.toByteArray(), count)
    }

    /** Her satırda bir numara; aynı numara bir kez yazılır. */
    fun numbers(context: Context): Export {
        val numbers = LinkedHashMap<String, String>()
        val columns = arrayOf(Phone.NUMBER, Phone.NORMALIZED_NUMBER)
        context.contentResolver.query(Phone.CONTENT_URI, columns, null, null, Phone.SORT_KEY_PRIMARY)?.use { c ->
            while (c.moveToNext()) {
                val number = c.getString(0)?.takeIf { it.isNotBlank() } ?: continue
                numbers.putIfAbsent(c.getString(1) ?: PhoneNumberUtils.normalizeNumber(number), number)
            }
        }
        return Export(numbers.values.joinToString("\n", postfix = "\n").toByteArray(), numbers.size)
    }
}
