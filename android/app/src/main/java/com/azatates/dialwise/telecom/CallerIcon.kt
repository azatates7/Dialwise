package com.azatates.dialwise.telecom

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.BitmapShader
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.Shader
import android.graphics.Typeface
import android.net.Uri
import android.util.Log
import com.azatates.dialwise.AppLanguage
import java.util.Locale

/** Bildirimlerdeki yuvarlak kişi resmi. */
object CallerIcon {

    private const val SIZE = 192

    /** src/theme/colors.ts, lightTones ile aynı: kişi bildirimde ve uygulamada aynı renktedir. */
    private val TONES = listOf(
        "#DCE6FD" to "#1F4FB8",
        "#FBE3D3" to "#96430F",
        "#D9F0DD" to "#1C6B30",
        "#EBDDF8" to "#6A2C9E",
        "#FCDCE4" to "#A11D48",
        "#D5EFF0" to "#13616A",
        "#FBEBC4" to "#7A5300",
    )

    /** src/components/Avatar.tsx, toneOf ile aynı sonucu verir. */
    internal fun toneOf(name: String, count: Int = TONES.size): Int {
        var hash = 0
        name.codePoints().forEach { hash = (hash * 31 + it) % 100_003 }
        return hash % count
    }

    /** Renkli dairede baş harf; isim yoksa null. */
    fun letter(context: Context, name: String): Bitmap? {
        val label = name.trim().ifEmpty { return null }
        val (background, text) = TONES[toneOf(label)]
        val locale = if (AppLanguage.isTurkish(context)) Locale.forLanguageTag("tr") else Locale.ENGLISH
        val initial = String(Character.toChars(label.codePointAt(0))).uppercase(locale)
        val bitmap = Bitmap.createBitmap(SIZE, SIZE, Bitmap.Config.ARGB_8888)
        val canvas = Canvas(bitmap)
        val paint = Paint(Paint.ANTI_ALIAS_FLAG)
        val half = SIZE / 2f
        paint.color = Color.parseColor(background)
        canvas.drawCircle(half, half, half, paint)
        paint.color = Color.parseColor(text)
        paint.textSize = SIZE * 0.42f
        paint.textAlign = Paint.Align.CENTER
        paint.typeface = Typeface.DEFAULT_BOLD
        canvas.drawText(initial, half, half - (paint.ascent() + paint.descent()) / 2, paint)
        return bitmap
    }

    /** Rehberdeki fotoğraf. Dosya okur; ana thread'de çağrılmaz. Okunamazsa null. */
    fun photo(context: Context, uri: String): Bitmap? {
        if (uri.isEmpty()) return null
        return try {
            val source = context.contentResolver.openInputStream(Uri.parse(uri))?.use(BitmapFactory::decodeStream)
            source?.let(::circle)
        } catch (e: Exception) {
            Log.w("CallerIcon", "Could not read the photo", e)
            null
        }
    }

    private fun circle(source: Bitmap): Bitmap {
        val scale = SIZE / minOf(source.width, source.height).toFloat()
        val shader = BitmapShader(source, Shader.TileMode.CLAMP, Shader.TileMode.CLAMP)
        shader.setLocalMatrix(
            Matrix().apply {
                setScale(scale, scale)
                postTranslate((SIZE - source.width * scale) / 2, (SIZE - source.height * scale) / 2)
            },
        )
        val paint = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG).apply { this.shader = shader }
        val bitmap = Bitmap.createBitmap(SIZE, SIZE, Bitmap.Config.ARGB_8888)
        Canvas(bitmap).drawCircle(SIZE / 2f, SIZE / 2f, SIZE / 2f, paint)
        return bitmap
    }
}
