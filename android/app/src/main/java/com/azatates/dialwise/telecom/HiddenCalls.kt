package com.azatates.dialwise.telecom

import android.content.Context
import android.telecom.Call
import android.telecom.TelecomManager
import com.azatates.dialwise.modules.AppSettingsModule

/** "Gizli numaraları engelle" ayarı (varsayılan kapalı): numarasını gizleyen arayan reddedilir. */
object HiddenCalls {

    private const val KEY_EMERGENCY = "lastEmergencyCall"

    /** Acil çağrıdan sonra ekipler gizli numaradan geri arayabilir; Android'in kendi engellemesi de bu kadar durur. */
    private const val EMERGENCY_PAUSE_MS = 48 * 60 * 60_000L

    fun shouldBlock(context: Context, call: Call): Boolean {
        val details = call.details
        if (details.callDirection != Call.Details.DIRECTION_INCOMING) return false
        val emergency = details.hasProperty(Call.Details.PROPERTY_EMERGENCY_CALLBACK_MODE) ||
            details.hasProperty(Call.Details.PROPERTY_NETWORK_IDENTIFIED_EMERGENCY_CALL) ||
            CallManager.activeCalls().any { it.direction == "outgoing" && EmergencyNumbers.contains(context, it.number) }
        return decide(
            enabled = AppSettingsModule.json(context).optBoolean("blockHidden", false),
            presentation = details.handlePresentation,
            emergency = emergency,
            sinceEmergencyMs = System.currentTimeMillis() - AppSettingsModule.prefs(context).getLong(KEY_EMERGENCY, 0),
        )
    }

    /** Yalnızca bilerek gizlenen numara: şebekenin iletemediği (yurt dışı gibi) numaralar engellenmez. */
    internal fun decide(enabled: Boolean, presentation: Int, emergency: Boolean, sinceEmergencyMs: Long): Boolean =
        enabled && presentation == TelecomManager.PRESENTATION_RESTRICTED && !emergency &&
            sinceEmergencyMs !in 0 until EMERGENCY_PAUSE_MS

    fun onCallEnded(context: Context, call: EndedCall) {
        if (call.incoming || !call.dialed || !EmergencyNumbers.contains(context, call.number)) return
        AppSettingsModule.prefs(context).edit().putLong(KEY_EMERGENCY, System.currentTimeMillis()).apply()
    }
}
