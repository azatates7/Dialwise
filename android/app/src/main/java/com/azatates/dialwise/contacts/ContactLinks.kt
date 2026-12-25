package com.azatates.dialwise.contacts

import android.content.Context
import android.content.Intent
import android.net.Uri
import com.azatates.dialwise.MainActivity

/**
 * Uygulamanın kendi içindeki adresler: dialwise://contact/5. Manifest'te yayınlanmaz; bildirim, kısayol ve
 * ContactIntentActivity MainActivity'yi bununla açar, JS tarafında contactLinks.ts okur.
 */
object ContactLinks {

    private fun builder(page: String) = Uri.Builder().scheme("dialwise").authority(page)

    fun contact(id: Long): Uri = builder("contact").appendPath(id.toString()).build()

    /** Kısayollar için: id değişse de aynı kişiyi bulur. */
    fun lookup(key: String): Uri = builder("lookup").appendQueryParameter("key", key).build()

    fun edit(id: Long, fields: Map<String, String>): Uri =
        builder("edit").appendPath(id.toString()).apply { fields.forEach(::appendQueryParameter) }.build()

    fun create(fields: Map<String, String>): Uri =
        builder("new").apply { fields.forEach(::appendQueryParameter) }.build()

    /** Yeni kişi veya var olana ekle: kullanıcı seçer. */
    fun attach(fields: Map<String, String>): Uri =
        builder("attach").apply { fields.forEach(::appendQueryParameter) }.build()

    fun import(): Uri = builder("import").build()

    fun intent(context: Context, uri: Uri): Intent = Intent(Intent.ACTION_VIEW, uri, context, MainActivity::class.java)
        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
}
