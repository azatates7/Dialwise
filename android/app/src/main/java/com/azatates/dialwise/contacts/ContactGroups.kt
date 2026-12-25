package com.azatates.dialwise.contacts

import android.accounts.Account
import android.content.ContentProviderOperation
import android.content.ContentUris
import android.content.ContentValues
import android.content.Context
import android.provider.ContactsContract
import android.provider.ContactsContract.CommonDataKinds.GroupMembership
import android.provider.ContactsContract.Data
import android.provider.ContactsContract.Groups

/**
 * Kişi grupları (Google'da "etiket"). Android'de grup hesaba aittir; aynı adlı gruplar burada tek gruptur ve
 * kişi, kendi hesabındaki aynı adlı gruba eklenir.
 */
object ContactGroups {

    class Group(val title: String, val members: Set<Long>)

    private class Row(val id: Long, val title: String, val account: Account?)

    private fun rows(context: Context): List<Row> {
        val rows = ArrayList<Row>()
        context.contentResolver.query(
            Groups.CONTENT_URI,
            arrayOf(
                Groups._ID, Groups.TITLE, Groups.ACCOUNT_TYPE, Groups.ACCOUNT_NAME,
                Groups.SYSTEM_ID, Groups.AUTO_ADD, Groups.FAVORITES,
            ),
            "${Groups.DELETED} = 0",
            null,
            Groups.TITLE,
        )?.use { c ->
            while (c.moveToNext()) {
                val title = c.getString(1)?.trim().orEmpty()
                // "My Contacts" ve "Starred" tüm rehberi ve favorileri tutar; kullanıcının grubu değildir.
                val system = c.getString(4) == "Contacts" || c.getInt(5) != 0 || c.getInt(6) != 0
                if (title.isEmpty() || system) continue
                val account = c.getString(2)?.let { type -> c.getString(3)?.let { Account(it, type) } }
                rows.add(Row(c.getLong(0), title.removePrefix("System Group: "), account))
            }
        }
        return rows
    }

    fun list(context: Context): List<Group> {
        val rows = rows(context)
        val members = HashMap<Long, HashSet<Long>>()
        context.contentResolver.query(
            Data.CONTENT_URI,
            arrayOf(GroupMembership.GROUP_ROW_ID, Data.CONTACT_ID),
            "${Data.MIMETYPE} = ?",
            arrayOf(GroupMembership.CONTENT_ITEM_TYPE),
            null,
        )?.use { c -> while (c.moveToNext()) members.getOrPut(c.getLong(0)) { HashSet() }.add(c.getLong(1)) }
        return rows.groupBy { it.title }.map { (title, same) ->
            Group(title, same.flatMap { members[it.id].orEmpty() }.toSet())
        }
    }

    fun create(context: Context, title: String) {
        if (rows(context).any { it.title == title }) return
        create(context, title, ContactAccounts.systemDefault(context) ?: ContactAccounts.cloud(context).firstOrNull())
    }

    private fun create(context: Context, title: String, account: Account?): Long {
        val values = ContentValues().apply {
            put(Groups.TITLE, title)
            put(Groups.GROUP_VISIBLE, 1)
            if (account != null) {
                put(Groups.ACCOUNT_TYPE, account.type)
                put(Groups.ACCOUNT_NAME, account.name)
            }
        }
        val uri = context.contentResolver.insert(Groups.CONTENT_URI, values)
        return ContentUris.parseId(checkNotNull(uri) { "The group was not saved" })
    }

    fun rename(context: Context, title: String, next: String) = rows(context).filter { it.title == title }.forEach {
        val uri = ContentUris.withAppendedId(Groups.CONTENT_URI, it.id)
        context.contentResolver.update(uri, ContentValues().apply { put(Groups.TITLE, next) }, null, null)
    }

    /** Grup silinir, kişiler kalır. */
    fun delete(context: Context, title: String) = rows(context).filter { it.title == title }.forEach {
        context.contentResolver.delete(ContentUris.withAppendedId(Groups.CONTENT_URI, it.id), null, null)
    }

    fun setMember(context: Context, title: String, contacts: List<Long>, member: Boolean) {
        val groups = rows(context).filter { it.title == title }.toMutableList()
        val ops = ArrayList<ContentProviderOperation>()
        for (contact in contacts) {
            val raws = ContactWriter.writableAccounts(context, contact)
            check(raws.isNotEmpty()) { "The contact can't be changed" }
            if (!member) {
                if (groups.isEmpty()) continue
                ops.add(
                    ContentProviderOperation.newDelete(Data.CONTENT_URI).withSelection(
                        "${Data.MIMETYPE} = ? AND ${GroupMembership.GROUP_ROW_ID} IN (${groups.joinToString(",") { "${it.id}" }})" +
                            " AND ${Data.RAW_CONTACT_ID} IN (${raws.keys.joinToString(",")})",
                        arrayOf(GroupMembership.CONTENT_ITEM_TYPE),
                    ).build(),
                )
                continue
            }
            if (isMember(context, groups.map { it.id }, contact)) continue
            // Tek kayda eklemek yeter; önce grubun zaten bulunduğu hesap denenir.
            val (raw, account) = raws.entries.firstOrNull { r -> groups.any { it.account == r.value } }?.toPair()
                ?: raws.entries.first().toPair()
            val group = groups.firstOrNull { it.account == account }?.id
                ?: create(context, title, account).also { groups.add(Row(it, title, account)) }
            ops.add(
                ContentProviderOperation.newInsert(Data.CONTENT_URI)
                    .withValue(Data.RAW_CONTACT_ID, raw)
                    .withValue(Data.MIMETYPE, GroupMembership.CONTENT_ITEM_TYPE)
                    .withValue(GroupMembership.GROUP_ROW_ID, group)
                    .build(),
            )
        }
        ops.chunked(400).forEach { context.contentResolver.applyBatch(ContactsContract.AUTHORITY, ArrayList(it)) }
    }

    private fun isMember(context: Context, groups: List<Long>, contact: Long): Boolean = groups.isNotEmpty() &&
        context.contentResolver.query(
            Data.CONTENT_URI,
            arrayOf(Data._ID),
            "${Data.MIMETYPE} = ? AND ${Data.CONTACT_ID} = ? AND ${GroupMembership.GROUP_ROW_ID} IN (${groups.joinToString(",")})",
            arrayOf(GroupMembership.CONTENT_ITEM_TYPE, contact.toString()),
            null,
        )?.use { it.count > 0 } == true
}
