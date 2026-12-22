package com.azatates.dialwise.recording

import android.content.Context
import android.telephony.TelephonyManager
import com.azatates.dialwise.contacts.ContactLookup
import com.azatates.dialwise.modules.AppSettingsModule
import org.json.JSONObject

/** Otomatik kayıt kuralı. Ayar JS'te değiştirilir (src/store/settings.ts, autoRecord), burada okunur. */
object AutoRecord {

    /** Varsayılan kapalı: kullanıcı Ayarlar'dan açmadıkça hiçbir arama kendiliğinden kaydedilmez. */
    private fun mode(context: Context): String = settings(context).optString("autoRecord", "off")

    /** Bu süreden eski kayıtlar silinir. 0: silinmez. */
    fun deleteAfterDays(context: Context): Int = settings(context).optInt("deleteAfterDays", 0)

    private fun settings(context: Context): JSONObject =
        JSONObject(AppSettingsModule.prefs(context).getString(AppSettingsModule.KEY_SETTINGS, null) ?: "{}")

    /** Bu arama kendiliğinden kaydedilsin mi? Rehber ve veritabanı okur; ana thread'de çağrılmaz. */
    fun shouldRecord(context: Context, number: String): Boolean {
        val mode = mode(context)
        if (mode == "off" || isEmergency(context, number)) return false
        if (mode == "all") return true
        val contact = ContactLookup.find(context, number)
        return when (mode) {
            "selected" -> contact != null && RecordingsDb.get(context).autoRecordKeys().any {
                it == contact.lookupKey || ContactLookup.idOf(context, it) == contact.id
            }
            "unknown" -> contact == null
            else -> false
        }
    }

    private fun isEmergency(context: Context, number: String): Boolean =
        number.isNotEmpty() &&
            context.getSystemService(TelephonyManager::class.java)?.isEmergencyNumber(number) == true
}
