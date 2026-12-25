package com.azatates.dialwise.contacts

import android.content.Context
import android.graphics.Bitmap
import android.graphics.ImageDecoder
import android.graphics.Rect
import android.net.Uri
import java.io.ByteArrayOutputStream
import java.io.File
import java.util.UUID

/** Kişi fotoğrafı: ortadan kare kesilir ve küçültülür. Geçici dosyalar uygulamanın önbelleğindedir. */
object ContactPhotos {

    private const val SIZE = 720

    private fun directory(context: Context) = File(context.cacheDir, "photo").apply { mkdirs() }

    /** Kameranın yazacağı dosya. */
    fun cameraFile(context: Context) = File(directory(context), "camera.jpg").apply { delete() }

    fun clear(context: Context) {
        directory(context).listFiles()?.forEach { it.delete() }
    }

    fun jpeg(source: ImageDecoder.Source): ByteArray {
        val bitmap = ImageDecoder.decodeBitmap(source) { decoder, info, _ ->
            decoder.allocator = ImageDecoder.ALLOCATOR_SOFTWARE
            val (w, h) = info.size.width to info.size.height
            val scale = minOf(1f, SIZE.toFloat() / minOf(w, h))
            val width = (w * scale).toInt().coerceAtLeast(1)
            val height = (h * scale).toInt().coerceAtLeast(1)
            decoder.setTargetSize(width, height)
            val side = minOf(width, height)
            val (x, y) = (width - side) / 2 to (height - side) / 2
            decoder.crop = Rect(x, y, x + side, y + side)
        }
        val out = ByteArrayOutputStream()
        bitmap.compress(Bitmap.CompressFormat.JPEG, 85, out)
        bitmap.recycle()
        return out.toByteArray()
    }

    /** Hazırlanan fotoğrafın adresi; kaydedilene kadar formda bununla gösterilir. */
    fun prepare(context: Context, uri: Uri): String {
        val bytes = jpeg(ImageDecoder.createSource(context.contentResolver, uri))
        val file = File(directory(context), "${UUID.randomUUID()}.jpg")
        file.writeBytes(bytes)
        return Uri.fromFile(file).toString()
    }

    /** prepare() ile hazırlanmış dosya; başka bir yol verilirse hata. */
    fun read(context: Context, address: String): ByteArray {
        val file = File(directory(context), checkNotNull(Uri.parse(address).lastPathSegment))
        return file.readBytes()
    }
}
