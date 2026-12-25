package com.azatates.dialwise.contacts

import android.accounts.Account
import android.content.ContentResolver
import android.content.Context
import android.os.Build
import android.provider.ContactsContract
import android.provider.ContactsContract.Groups
import android.provider.ContactsContract.RawContacts

/** Kişilerin durduğu hesaplar: telefon, Google… Hesap listesi izni istenmez; rehberdeki kayıtlardan bulunur. */
object ContactAccounts {

    /** Mesajlaşma uygulamaları rehbere kendi kayıtlarını ekler; bunlara yazılan bilgi kaybolur. */
    private val APP_ACCOUNTS = listOf(
        "com.whatsapp", "org.telegram", "org.thunderdog", "org.thoughtcrime", "com.viber", "com.skype", "com.facebook",
    )

    private fun adapters() = ContentResolver.getSyncAdapterTypes().filter { it.authority == ContactsContract.AUTHORITY }

    /** Bu hesaptaki kayıtlar değiştirilebilir mi? SIM kayıtları SIM'e yazılmadığı için değiştirilemez sayılır. */
    fun writable(): (type: String?) -> Boolean {
        val readOnly = adapters().filterNot { it.supportsUploading() }.map { it.accountType }.toSet()
        return { type ->
            type == null || (type !in readOnly && !isSim(type) && APP_ACCOUNTS.none(type::startsWith))
        }
    }

    private fun isSim(type: String) = type.split('.').any { it.equals("sim", true) || it.equals("usim", true) }

    /** Eşitlenen ve yazılabilen hesaplar. */
    fun cloud(context: Context): List<Account> {
        val types = adapters().filter { it.supportsUploading() }.map { it.accountType }.toSet()
        val found = LinkedHashSet<Account>()
        for (uri in listOf(ContactsContract.Settings.CONTENT_URI, Groups.CONTENT_URI, RawContacts.CONTENT_URI)) {
            context.contentResolver.query(uri, arrayOf("account_type", "account_name"), null, null, null)?.use { c ->
                while (c.moveToNext()) {
                    val type = c.getString(0) ?: continue
                    val name = c.getString(1) ?: continue
                    if (type in types && APP_ACCOUNTS.none(type::startsWith)) found.add(Account(name, type))
                }
            }
        }
        return found.toList()
    }

    /** Hesap belirtilmeyen yeni kişinin gideceği yer; telefonun kendisiyse veya bilinmiyorsa null. */
    fun systemDefault(context: Context): Account? {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.BAKLAVA) return null
        return runCatching { RawContacts.DefaultAccount.getDefaultAccountForNewContacts(context.contentResolver).account }
            .getOrNull()
    }
}
