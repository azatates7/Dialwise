package com.azatates.dialwise.telecom

import android.content.Context
import android.os.PowerManager

/**
 * Görüşme sırasında telefon kulağa yaklaşınca ekranı kapatır; yanağın düğmelere basması önlenir.
 * Yalnızca ses ahizedeyken: hoparlör, Bluetooth veya kablolu kulaklıkta ekran açık kalır.
 */
object ProximityScreen {

    private val TALKING = setOf("active", "dialing", "connecting", "holding")
    private var lock: PowerManager.WakeLock? = null

    fun update(context: Context) {
        val wanted = CallManager.audioInfo().route == "earpiece" &&
            CallManager.activeCalls().any { it.state in TALKING }
        if (wanted) acquire(context) else release()
    }

    // Süre sınırı yok: görüşme ne kadar sürerse sürsün gerekli; servis kapanırken de bırakılır.
    @Suppress("WakelockTimeout")
    private fun acquire(context: Context) {
        val current = lock ?: create(context) ?: return
        lock = current
        if (!current.isHeld) current.acquire()
    }

    /** Telefon hâlâ kulaktaysa ekran, uzaklaşınca açılır. */
    fun release() {
        lock?.takeIf { it.isHeld }?.release(PowerManager.RELEASE_FLAG_WAIT_FOR_NO_PROXIMITY)
    }

    private fun create(context: Context): PowerManager.WakeLock? {
        val power = context.applicationContext.getSystemService(PowerManager::class.java) ?: return null
        val level = PowerManager.PROXIMITY_SCREEN_OFF_WAKE_LOCK
        if (!power.isWakeLockLevelSupported(level)) return null
        return power.newWakeLock(level, "Dialwise:proximity").apply { setReferenceCounted(false) }
    }
}
