package com.azatates.dialwise.recording

import android.content.Context
import android.provider.CallLog.Calls
import android.telephony.PhoneNumberUtils

/** Kaydı sistem arama geçmişindeki satırla eşleştirir. */
object CallLogMatcher {

    // Geçmişteki tarih çalmanın, kayıttaki ise görüşmenin başladığı andır.
    private const val WINDOW_MS = 60_000L

    fun matches(recordedNumber: String, startedAt: Long, callNumber: String, callDate: Long): Boolean =
        callDate in (startedAt - WINDOW_MS)..startedAt && sameNumber(recordedNumber, callNumber)

    /** Eşleşen en yeni satırın id'si. Sistem satırı henüz yazmadıysa null. */
    fun find(context: Context, number: String, startedAt: Long): Long? =
        context.contentResolver.query(
            Calls.CONTENT_URI,
            arrayOf(Calls._ID, Calls.NUMBER, Calls.NUMBER_PRESENTATION, Calls.DATE),
            "${Calls.DATE} BETWEEN ? AND ?",
            arrayOf((startedAt - WINDOW_MS).toString(), startedAt.toString()),
            "${Calls.DATE} DESC",
        )?.use { c ->
            while (c.moveToNext()) {
                val visible = c.getInt(2) == Calls.PRESENTATION_ALLOWED
                val callNumber = if (visible) c.getString(1).orEmpty() else ""
                if (matches(number, startedAt, callNumber, c.getLong(3))) return@use c.getLong(0)
            }
            null
        }

    @Suppress("DEPRECATION") // areSamePhoneNumber API 31 istiyor
    fun sameNumber(a: String, b: String): Boolean =
        if (a.isEmpty() || b.isEmpty()) a == b else PhoneNumberUtils.compare(a, b)
}
