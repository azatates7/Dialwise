package com.azatates.dialwise.telecom

import android.annotation.SuppressLint
import android.content.Context
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.telecom.TelecomManager
import android.util.Log
import com.azatates.dialwise.modules.AppSettingsModule

/** "Ters çevirince sustur" ayarı: çalarken telefon yüz üstü çevrilirse zil susar, arama reddedilmez. */
object FlipToSilence : SensorEventListener {

    private const val FACE_DOWN = -8f
    private const val NOT_FACE_DOWN = -4f
    private const val HOLD_NS = 300_000_000L

    private var context: Context? = null

    /** Zaten yüz üstü duran telefonda çevirme hareketi yoktur; zil çalmaya devam eder. */
    private var wasUp = false
    private var downSince = 0L

    fun update(context: Context) {
        val ringing = CallManager.activeCalls().any { it.state == "ringing" }
        if (!ringing) {
            stop()
        } else if (this.context == null && AppSettingsModule.json(context).optBoolean("flipToSilence", false)) {
            start(context.applicationContext)
        }
    }

    private fun start(app: Context) {
        val sensors = app.getSystemService(SensorManager::class.java) ?: return
        val sensor = sensors.getDefaultSensor(Sensor.TYPE_ACCELEROMETER) ?: return
        context = app
        wasUp = false
        downSince = 0
        sensors.registerListener(this, sensor, SensorManager.SENSOR_DELAY_UI)
    }

    fun stop() {
        context?.getSystemService(SensorManager::class.java)?.unregisterListener(this)
        context = null
    }

    override fun onSensorChanged(event: SensorEvent) {
        val z = event.values[2]
        if (z > NOT_FACE_DOWN) wasUp = true
        if (z > FACE_DOWN) {
            downSince = 0
        } else if (downSince == 0L) {
            downSince = event.timestamp
        } else if (wasUp && event.timestamp - downSince > HOLD_NS) {
            wasUp = false
            silence()
        }
    }

    override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) = Unit

    // Varsayılan telefon uygulamasına izinsiz açık.
    @SuppressLint("MissingPermission")
    private fun silence() {
        try {
            context?.getSystemService(TelecomManager::class.java)?.silenceRinger()
        } catch (e: SecurityException) {
            Log.w("FlipToSilence", "Could not silence the ringer", e)
        }
    }
}
