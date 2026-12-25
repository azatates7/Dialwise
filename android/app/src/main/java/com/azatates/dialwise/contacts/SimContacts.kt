package com.azatates.dialwise.contacts

import android.content.Context
import android.net.Uri
import android.os.Build
import android.provider.ContactsContract.CommonDataKinds.Phone
import android.provider.SimPhonebookContract.ElementaryFiles
import android.provider.SimPhonebookContract.SimRecords

/** SIM karttaki kişiler. Yalnızca okunur, SIM'e yazılmaz. */
object SimContacts {

    fun read(context: Context): List<ContactRecord> {
        val found = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) modern(context) else legacy(context)
        return found.filter { (_, number) -> number.isNotBlank() }.distinct()
            .map { (name, number) -> ContactRecord(name.trim(), listOf(ContactEntry(number, Phone.TYPE_MOBILE))) }
    }

    @androidx.annotation.RequiresApi(Build.VERSION_CODES.S)
    private fun modern(context: Context): List<Pair<String, String>> {
        val sims = ArrayList<Int>()
        context.contentResolver.query(
            ElementaryFiles.CONTENT_URI,
            arrayOf(ElementaryFiles.SUBSCRIPTION_ID, ElementaryFiles.EF_TYPE),
            null,
            null,
            null,
        )?.use { c -> while (c.moveToNext()) if (c.getInt(1) == ElementaryFiles.EF_ADN) sims.add(c.getInt(0)) }
        return sims.flatMap { sim ->
            read(context, SimRecords.getContentUri(sim, ElementaryFiles.EF_ADN), SimRecords.NAME, SimRecords.PHONE_NUMBER)
        }
    }

    /** Android 10 ve 11: SimPhonebookContract yok. */
    private fun legacy(context: Context) = read(context, Uri.parse("content://icc/adn"), "name", "number")

    private fun read(context: Context, uri: Uri, name: String, number: String): List<Pair<String, String>> {
        val rows = ArrayList<Pair<String, String>>()
        context.contentResolver.query(uri, null, null, null, null)?.use { c ->
            val (nameColumn, numberColumn) = c.getColumnIndex(name) to c.getColumnIndex(number)
            while (numberColumn >= 0 && c.moveToNext()) {
                rows.add((if (nameColumn >= 0) c.getString(nameColumn).orEmpty() else "") to c.getString(numberColumn).orEmpty())
            }
        }
        return rows
    }
}
