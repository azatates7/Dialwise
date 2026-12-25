package com.azatates.dialwise.telecom

import android.app.KeyguardManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.os.Handler
import android.os.Looper
import android.os.PowerManager
import android.telecom.Call
import android.telecom.CallAudioState
import android.telecom.InCallService
import android.util.Log
import androidx.core.content.ContextCompat
import com.azatates.dialwise.followup.FollowUps
import com.azatates.dialwise.recording.RecordingController

/**
 * Sistem, uygulama varsayılan telefon uygulamasıyken her çağrı için bu servise bağlanır.
 * Çağrıları CallManager'a iletir, bildirimleri ve görüşme ekranını yönetir.
 */
class PhoneInCallService : InCallService() {

    private val listener = object : CallManager.Listener {
        override fun onCallAdded(info: CallInfo) {
            // Telefon kullanılırken gelen aramada yalnızca üstten bildirim çıkar. Kilitliyken veya ekran
            // kapalıyken arama ekranı kilidin üstünde açılır; tam ekran bildirimi buna yetmeyebilir
            // (bildirim kapalı olabilir, bazı telefonlar yalnızca küçük bildirim gösterir).
            // Kilitliyken bildirim sessizdir: aynı arama iki yerde birden görünmez.
            val locked = isLocked()
            if (info.direction == "outgoing" || info.state == "select_account" || locked) openScreen()
            if (info.state == "ringing") watchScreen(locked)
            update()
        }

        override fun onCallStateChanged(info: CallInfo) = update()

        override fun onCallRemoved(id: String) = update()

        override fun onScreenVisibleChanged(visible: Boolean) {
            if (visible) {
                handler.removeCallbacks(screenCheck)
                screenFailed = false
            }
            updateNotification()
        }

        override fun onAudioStateChanged(audio: AudioInfo) = ProximityScreen.update(this@PhoneInCallService)

        override fun onCallEnded(call: EndedCall) {
            HiddenCalls.onCallEnded(this@PhoneInCallService, call)
            FollowUps.onCallEnded(this@PhoneInCallService, call)
        }
    }

    private val recordingListener = object : RecordingController.Listener {
        override fun onRecordingChanged(callId: String?) = updateNotification()
        override fun onRecordingsChanged() = Unit
    }

    private val handler = Handler(Looper.getMainLooper())
    private var screenFailed = false
    private val screenCheck = Runnable {
        if (!CallManager.screenVisible) {
            screenFailed = true
            updateNotification()
        }
    }

    /** Kilitliyken arama ekranı açılamazsa arama sessiz kalmasın diye düğmeli bildirime dönülür. */
    private fun watchScreen(locked: Boolean) {
        handler.removeCallbacks(screenCheck)
        screenFailed = false
        if (locked && !CallManager.screenVisible) handler.postDelayed(screenCheck, SCREEN_CHECK_MS)
    }

    /** Çalarken ekran kapatılıp yeniden açılırsa kilit ekranında bildirim değil arama ekranı görünür. */
    private val screenOnReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context, intent: Intent) {
            if (!CallManager.screenVisible && isLocked() && CallManager.activeCalls().any { it.state == "ringing" }) {
                openScreen()
            }
        }
    }

    override fun onCreate() {
        super.onCreate()
        CallManager.service = this
        CallNotificationHelper.ensureChannels(this)
        CallManager.addListener(listener)
        RecordingController.addListener(recordingListener)
        RecordingController.attach(this)
        ContextCompat.registerReceiver(
            this,
            screenOnReceiver,
            IntentFilter(Intent.ACTION_SCREEN_ON),
            ContextCompat.RECEIVER_NOT_EXPORTED,
        )
    }

    override fun onDestroy() {
        handler.removeCallbacks(screenCheck)
        unregisterReceiver(screenOnReceiver)
        RecordingController.detach()
        RecordingController.removeListener(recordingListener)
        CallManager.removeListener(listener)
        ProximityScreen.release()
        FlipToSilence.stop()
        CallNotificationHelper.cancel(this)
        if (CallManager.service === this) {
            CallManager.service = null
        }
        super.onDestroy()
    }

    override fun onCallAdded(call: Call) {
        super.onCallAdded(call)
        if (HiddenCalls.shouldBlock(this, call)) block(call) else CallManager.onCallAdded(call)
    }

    override fun onCallRemoved(call: Call) {
        CallManager.onCallRemoved(call)
        super.onCallRemoved(call)
    }

    /** Ekran ve bildirim açılmadan reddeder. Reddedilemezse arama görünmeden çalmasın diye normal gösterilir. */
    private fun block(call: Call) {
        call.reject(false, null)
        handler.postDelayed({
            if (CallManager.service === this && call in calls && CallManager.stateOf(call) == Call.STATE_RINGING) {
                CallManager.onCallAdded(call)
            }
        }, BLOCK_CHECK_MS)
    }

    @Deprecated("Android 14+ onCallEndpointChanged önerir; Android 10–13 desteği için bu kullanılıyor.")
    @Suppress("DEPRECATION")
    override fun onCallAudioStateChanged(audioState: CallAudioState?) {
        super.onCallAudioStateChanged(audioState)
        CallManager.onAudioStateChanged(audioState)
    }

    private fun isLocked(): Boolean =
        getSystemService(KeyguardManager::class.java)?.isKeyguardLocked == true ||
            getSystemService(PowerManager::class.java)?.isInteractive == false

    private fun openScreen() {
        try {
            startActivity(InCallActivity.intent(this))
        } catch (e: RuntimeException) {
            // Arama ekranı yine bildirimden açılabilir.
            Log.w("PhoneInCallService", "Could not open the call screen", e)
        }
    }

    private fun update() {
        updateNotification()
        ProximityScreen.update(this)
        FlipToSilence.update(this)
    }

    /** Çalan arama varsa "gelen arama", yoksa ilk canlı çağrı için "devam eden arama" bildirimi. */
    private fun updateNotification() {
        val calls = CallManager.activeCalls()
        val ringing = calls.firstOrNull { it.state == "ringing" }
        val live = calls.firstOrNull {
            it.parentId.isEmpty() && it.state != "disconnected" && it.state != "disconnecting"
        }
        when {
            ringing != null -> CallNotificationHelper.showIncoming(
                this,
                ringing,
                banner = IncomingAlert.needsBanner(CallManager.screenVisible, isLocked(), screenFailed),
            )
            live != null -> CallNotificationHelper.showOngoing(this, live, RecordingController.recordingCallId != null)
            else -> CallNotificationHelper.cancel(this)
        }
    }

    private companion object {
        const val BLOCK_CHECK_MS = 2_000L
        const val SCREEN_CHECK_MS = 2_000L
    }
}
