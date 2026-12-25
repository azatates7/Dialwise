package com.azatates.dialwise.recording

import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.util.Log
import androidx.core.app.ServiceCompat
import java.io.File
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import kotlin.random.Random

/** Kayıt süresince çalışan ön plan servisi. Ne zaman başlayıp biteceğini RecordingController söyler. */
class RecorderService : Service() {

    private val handler = Handler(Looper.getMainLooper())
    private var recorder: AudioRecorder? = null
    private var helper: RecordingHelper.Connection? = null

    /** Sistem en az bir kontrolde mikrofonu açık bıraktı mı; hiç kontrol edilemediyse null. */
    private var heard: Boolean? = null

    private val silenceProbe = object : Runnable {
        override fun run() {
            recorder?.let {
                probe(it)
                it.hasSound()
            }
            handler.postDelayed(this, PROBE_INTERVAL_MS)
        }
    }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        // helper varsa yardımcıya bağlanılıyor; kayıt birazdan başlayacak.
        if (recorder != null || helper != null) return START_NOT_STICKY
        if (RecordingController.session == null) {
            stopSelf()
            return START_NOT_STICKY
        }
        instance = this
        try {
            startInForeground()
        } catch (e: Exception) {
            // Örn. Android 12+ arka plandan başlatma, Android 14+ mikrofon servisi kısıtı.
            instance = null
            stopSelf()
            RecordingController.onServiceRefused(e, intent?.getBooleanExtra(EXTRA_LAST_ATTEMPT, false) ?: false)
            return START_NOT_STICKY
        }
        if (RecordingHelper.isInstalled(this)) {
            helper = RecordingHelper.connect(this) { remote -> begin(remote?.let(::HelperRecorder)) }
        } else {
            begin(null)
        }
        return START_NOT_STICKY
    }

    /** Yardımcı kurulu ve hazırsa o kaydeder; değilse uygulama kendisi dener. */
    private fun begin(assistant: AudioRecorder?) {
        val engine = assistant?.takeIf(::tryStart) ?: CallRecorder(this).takeIf(::tryStart)
        if (engine != null) {
            recorder = engine
            handler.postDelayed(silenceProbe, PROBE_INTERVAL_MS)
            RecordingController.onStarted()
        } else {
            close()
            RecordingController.onFailed()
        }
    }

    private fun tryStart(engine: AudioRecorder): Boolean = try {
        engine.start(newFile())
    } catch (e: Exception) {
        Log.e(RecordingController.TAG, "Recorder failed to start", e)
        false
    }

    /** Kaydı bitirir ve servisi kapatır. */
    fun finish() {
        val engine = recorder
        recorder = null
        handler.removeCallbacks(silenceProbe)
        val silence = engine?.let { silenceOf(it) } ?: Silence.NONE
        val result = try {
            engine?.stop()
        } catch (e: Exception) {
            Log.e(RecordingController.TAG, "Recorder failed to stop", e)
            null
        }
        close()
        RecordingController.onFinished(result, silence)
    }

    override fun onDestroy() {
        if (recorder != null) finish()
        helper?.close()
        if (instance === this) instance = null
        super.onDestroy()
    }

    private fun silenceOf(engine: AudioRecorder): String {
        probe(engine)
        return when {
            engine.hasSound() -> Silence.NONE
            heard == false -> Silence.BLOCKED
            else -> Silence.EMPTY
        }
    }

    private fun probe(engine: AudioRecorder) {
        val silenced = engine.isSilenced() ?: return
        heard = heard == true || !silenced
    }

    private fun close() {
        helper?.close()
        helper = null
        instance = null
        ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE)
        stopSelf()
    }

    private fun startInForeground() {
        // Mikrofon tipi Android 11'de geldi.
        val type = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            ServiceInfo.FOREGROUND_SERVICE_TYPE_PHONE_CALL or ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE
        } else {
            ServiceInfo.FOREGROUND_SERVICE_TYPE_PHONE_CALL
        }
        ServiceCompat.startForeground(
            this,
            RecordingNotifications.ONGOING_ID,
            RecordingNotifications.ongoing(this),
            type,
        )
    }

    /** CallRecorder'daki ad biçimi: yyyyMMdd_HHmmss_<4 rakam>.m4a. Uygulamaya özel klasör, izin gerekmez. */
    private fun newFile(): File {
        val dir = File(filesDir, "recordings").also { it.mkdirs() }
        val stamp = SimpleDateFormat("yyyyMMdd_HHmmss", Locale.US).format(Date())
        return File(dir, "${stamp}_${Random.nextInt(1000, 10000)}.m4a")
    }

    companion object {
        private const val EXTRA_LAST_ATTEMPT = "last_attempt"
        private const val PROBE_INTERVAL_MS = 3_000L

        /** Kayıt yapan servis; yalnızca ana thread'de kullanılır. */
        var instance: RecorderService? = null
            private set

        /**
         * startForegroundService yerine startService: o yolda servis ön plana geçemezse sistem uygulamayı
         * çökertir ve arama ekranı da kapanır. Görüşme sırasında uygulama ön planda sayıldığı için bu yeterli.
         */
        fun start(context: Context, lastAttempt: Boolean) {
            context.startService(
                Intent(context, RecorderService::class.java).putExtra(EXTRA_LAST_ATTEMPT, lastAttempt),
            )
        }
    }
}
