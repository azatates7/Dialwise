package com.azatates.dialwise.telecom

import android.telecom.Call
import android.telecom.CallAudioState
import android.telecom.InCallService
import com.azatates.dialwise.followup.FollowUps
import com.azatates.dialwise.recording.RecordingController

/**
 * Sistem, uygulama varsayılan telefon uygulamasıyken her çağrı için bu servise bağlanır.
 * Çağrıları CallManager'a iletir, bildirimleri ve görüşme ekranını yönetir.
 */
class PhoneInCallService : InCallService() {

    private val listener = object : CallManager.Listener {
        override fun onCallAdded(info: CallInfo) {
            // Giden aramada görüşme ekranı hemen açılır. Gelen aramada yalnızca bildirim gösterilir:
            // kilit ekranında/ekran kapalıyken full-screen intent görüşme ekranını açar,
            // telefon kullanılıyorsa üstten bildirim çıkar.
            if (info.direction == "outgoing" || info.state == "select_account") {
                startActivity(InCallActivity.intent(this@PhoneInCallService))
            }
            update()
        }

        override fun onCallStateChanged(info: CallInfo) = update()

        override fun onCallRemoved(id: String) = update()

        override fun onAudioStateChanged(audio: AudioInfo) = ProximityScreen.update(this@PhoneInCallService)

        override fun onCallEnded(call: EndedCall) = FollowUps.onCallEnded(this@PhoneInCallService, call)
    }

    private val recordingListener = object : RecordingController.Listener {
        override fun onRecordingChanged(callId: String?) = updateNotification()
        override fun onRecordingsChanged() = Unit
    }

    override fun onCreate() {
        super.onCreate()
        CallManager.service = this
        CallNotificationHelper.ensureChannels(this)
        CallManager.addListener(listener)
        RecordingController.addListener(recordingListener)
        RecordingController.attach(this)
    }

    override fun onDestroy() {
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
        CallManager.onCallAdded(call)
    }

    override fun onCallRemoved(call: Call) {
        CallManager.onCallRemoved(call)
        super.onCallRemoved(call)
    }

    @Deprecated("Android 14+ onCallEndpointChanged önerir; Android 10–13 desteği için bu kullanılıyor.")
    @Suppress("DEPRECATION")
    override fun onCallAudioStateChanged(audioState: CallAudioState?) {
        super.onCallAudioStateChanged(audioState)
        CallManager.onAudioStateChanged(audioState)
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
            ringing != null -> CallNotificationHelper.showIncoming(this, ringing)
            live != null -> CallNotificationHelper.showOngoing(this, live, RecordingController.recordingCallId != null)
            else -> CallNotificationHelper.cancel(this)
        }
    }
}