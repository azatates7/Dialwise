package com.azatates.dialwise.recording

import android.Manifest
import android.annotation.SuppressLint
import android.content.Context
import android.content.pm.PackageManager
import android.os.Handler
import android.os.Looper
import android.telephony.PhoneNumberUtils
import android.util.Log
import androidx.core.content.ContextCompat
import com.azatates.dialwise.contacts.ContactLookup
import com.azatates.dialwise.modules.AppSettingsModule
import com.azatates.dialwise.telecom.AudioInfo
import com.azatates.dialwise.telecom.CallInfo
import com.azatates.dialwise.telecom.CallManager
import com.azatates.dialwise.telecom.SimCountry
import java.util.concurrent.CopyOnWriteArraySet
import java.util.concurrent.Executors

/**
 * Kaydın ne zaman başlayıp biteceğine karar verir; ses işini RecorderService yapar.
 *
 * Kural: buradaki hiçbir hata aramayı etkileyemez. CallManager'dan gelen her çağrı guard() içinde çalışır.
 * Durum yalnızca ana thread'de değişir, veritabanı ve rehber işleri io üzerindedir.
 */
@SuppressLint("StaticFieldLeak") // Yalnızca applicationContext tutulur.
object RecordingController : CallManager.Listener {

    interface Listener {
        /** Kaydedilen çağrı; kayıt yoksa null. */
        fun onRecordingChanged(callId: String?)

        /** Kayıt eklendi, silindi veya arama geçmişiyle eşleşti. */
        fun onRecordingsChanged()
    }

    class Session(val callId: String, val number: String, val direction: String, val startedAt: Long, val account: String?)

    private class Saved(val rowId: Long, val number: String, val startedAt: Long)

    const val TAG = "Recording"
    private const val KEY_SILENCE = "last_recording_silence"
    private const val MIN_DURATION_MS = 1_000L
    private const val MATCH_DELAY_MS = 2_000L
    private const val MATCH_RETRIES = 3
    private const val DAY_MS = 24 * 60 * 60 * 1_000L

    private val handler = Handler(Looper.getMainLooper())
    private val io = Executors.newSingleThreadExecutor()
    private val listeners = CopyOnWriteArraySet<Listener>()
    private var context: Context? = null

    /** Süren veya başlatılmakta olan kayıt. */
    var session: Session? = null
        private set

    /** Ses gerçekten kaydedilirken çağrının id'si. */
    @Volatile
    var recordingCallId: String? = null
        private set

    /** Otomatik kayıt kuralı uygulanmış çağrılar; bekletmeden dönüşte yeniden uygulanmaz. */
    private val evaluated = HashSet<String>()

    /** Sistem mikrofon servisine arka planda izin vermediyse görüşme ekranı açılınca yeniden denenir. */
    private var retryWhenVisible = false

    // Çağrı bitince geçmişle eşleştirilecek kayıtlar. Yalnızca io üzerinde kullanılır.
    private val savedByCall = HashMap<String, MutableList<Saved>>()

    fun addListener(listener: Listener) {
        listeners.add(listener)
    }

    fun removeListener(listener: Listener) {
        listeners.remove(listener)
    }

    fun attach(context: Context) = guard {
        this.context = context.applicationContext
        CallManager.addListener(this)
    }

    fun detach() = guard {
        CallManager.removeListener(this)
        stop()
        evaluated.clear()
    }

    // ---- Çağrı olayları (ana thread) ----

    override fun onCallAdded(info: CallInfo) = onCallStateChanged(info)

    override fun onCallStateChanged(info: CallInfo) = guard {
        when (info.state) {
            // Birleştirilmiş görüşmenin numarası yok: kime ait olduğu bilinmediği için ayrıca kaydedilmez.
            "active" -> if (!info.conference && evaluated.add(info.id)) autoRecord(info)
            "disconnecting", "disconnected" -> stop(info.id)
        }
    }

    override fun onCallRemoved(id: String) = guard {
        evaluated.remove(id)
        stop(id)
        matchLater(id, attempt = 0)
    }

    override fun onAudioStateChanged(audio: AudioInfo) = Unit

    private fun autoRecord(info: CallInfo) {
        val context = context ?: return
        io.execute {
            guard {
                if (AutoRecord.shouldRecord(context, info.number)) {
                    handler.post {
                        guard {
                            if (hasMicPermission(context)) {
                                start(info.id)
                            } else {
                                RecordingNotifications.showPermissionNeeded(context)
                            }
                        }
                    }
                }
            }
        }
    }

    // ---- Komutlar (ana thread) ----

    /** Kaydı başlatır. Başka kayıt sürüyorsa veya çağrı bağlı değilse hiçbir şey yapmaz. */
    fun start(callId: String): Boolean {
        val context = context ?: return false
        if (session != null) return false
        val call = CallManager.activeCalls().firstOrNull { it.id == callId } ?: return false
        if (call.state != "active" && call.state != "holding") return false
        session = Session(
            callId = callId,
            number = call.number,
            direction = if (call.direction == "outgoing") "out" else "in",
            startedAt = call.connectTime.takeIf { it > 0 } ?: System.currentTimeMillis(),
            account = CallManager.accountId(callId),
        )
        retryWhenVisible = false
        startService(context)
        return true
    }

    /** Kaydı bitirir. callId verilirse yalnızca o çağrının kaydıysa. */
    fun stop(callId: String? = null) = guard {
        val current = session ?: return@guard
        if (callId != null && current.callId != callId) return@guard
        retryWhenVisible = false
        val service = RecorderService.instance
        if (service != null) {
            service.finish()
        } else {
            // Servis henüz başlamadı; başladığında kayıt olmadığını görüp kapanır.
            session = null
        }
    }

    fun onInCallVisible() = guard {
        val context = context
        if (retryWhenVisible && session != null && context != null) {
            retryWhenVisible = false
            startService(context, lastAttempt = true)
        }
    }

    fun hasMicPermission(context: Context): Boolean =
        ContextCompat.checkSelfPermission(context, Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED

    private fun startService(context: Context, lastAttempt: Boolean = false) {
        try {
            RecorderService.start(context, lastAttempt)
        } catch (e: Exception) {
            onServiceRefused(e, lastAttempt)
        }
    }

    // ---- RecorderService'ten gelenler (ana thread) ----

    internal fun onServiceRefused(error: Exception, lastAttempt: Boolean) {
        Log.w(TAG, "Recorder service could not start (lastAttempt=$lastAttempt)", error)
        if (lastAttempt) onFailed() else retryWhenVisible = true
    }

    internal fun onStarted() = guard {
        recordingCallId = session?.callId
        listeners.forEach { guard { it.onRecordingChanged(recordingCallId) } }
    }

    internal fun onFailed() = guard {
        session = null
        recordingCallId = null
        context?.let { RecordingNotifications.showFailed(it) }
        listeners.forEach { guard { it.onRecordingChanged(null) } }
    }

    /** result null ise kullanılabilir bir dosya oluşmadı. silence: ses yoksa nedeni. */
    internal fun onFinished(result: AudioRecorder.Result?, silence: String) = guard {
        val finished = session
        session = null
        recordingCallId = null
        listeners.forEach { guard { it.onRecordingChanged(null) } }
        val context = context
        if (finished == null || context == null || result == null) return@guard
        if (result.durationMs < MIN_DURATION_MS) {
            result.file.delete()
            return@guard
        }
        notifySilence(context, silence)
        val endedAt = System.currentTimeMillis()
        io.execute { guard { save(context, finished, result, endedAt, silence) } }
    }

    /** Aynı sorun her aramada yinelendiği için bir kez bildirilir; sesli bir kayıttan sonra yeniden bildirilebilir. */
    private fun notifySilence(context: Context, silence: String) {
        val prefs = AppSettingsModule.prefs(context)
        val previous = prefs.getString(KEY_SILENCE, Silence.NONE)
        if (silence == previous) return
        prefs.edit().putString(KEY_SILENCE, silence).apply()
        if (silence != Silence.NONE) RecordingNotifications.showSilenced(context, silence)
    }

    // ---- Veritabanı ve arama geçmişi (io) ----

    fun notifyChanged() = listeners.forEach { guard { it.onRecordingsChanged() } }

    /** "Eski kayıtları sil" ayarı açıksa süresi dolanları siler. */
    fun cleanUp(context: Context) = io.execute { guard { deleteExpired(context) } }

    private fun deleteExpired(context: Context) {
        val days = AutoRecord.deleteAfterDays(context)
        if (days <= 0) return
        val limit = System.currentTimeMillis() - days * DAY_MS
        val db = RecordingsDb.get(context)
        val deleted = db.all().filter { it.startedAt < limit }.count { db.delete(it) }
        if (deleted > 0) notifyChanged()
    }

    private fun save(context: Context, session: Session, result: AudioRecorder.Result, endedAt: Long, silence: String) {
        val rowId = RecordingsDb.get(context).insert(
            NewRecording(
                filePath = result.file.absolutePath,
                numberRaw = session.number,
                numberE164 = PhoneNumberUtils.formatNumberToE164(session.number, SimCountry.iso(context)),
                contactLookup = ContactLookup.find(context, session.number)?.lookupKey,
                direction = session.direction,
                startedAt = session.startedAt,
                endedAt = endedAt,
                durationMs = result.durationMs,
                sizeBytes = result.file.length(),
                phoneAccount = session.account,
                silence = silence,
            ),
        )
        savedByCall.getOrPut(session.callId) { mutableListOf() }
            .add(Saved(rowId, session.number, session.startedAt))
        Log.i(TAG, "Saved recording $rowId, ${result.durationMs} ms, source=${result.source}, silence=$silence")
        notifyChanged()
        deleteExpired(context)
    }

    /** Sistem aramayı geçmişe gecikmeli yazar: 2 sn sonra bakılır, bulunamazsa 3 kez daha denenir. */
    private fun matchLater(callId: String, attempt: Int) {
        val context = context ?: return
        handler.postDelayed({
            io.execute {
                guard {
                    val pending = savedByCall[callId] ?: return@guard
                    val matched = pending.filter { saved ->
                        val callLogId = CallLogMatcher.find(context, saved.number, saved.startedAt)
                        callLogId?.let { RecordingsDb.get(context).setCallLogId(saved.rowId, it) }
                        callLogId != null
                    }
                    pending.removeAll(matched)
                    if (matched.isNotEmpty()) notifyChanged()
                    if (pending.isEmpty() || attempt >= MATCH_RETRIES) {
                        savedByCall.remove(callId)
                    } else {
                        matchLater(callId, attempt + 1)
                    }
                }
            }
        }, MATCH_DELAY_MS)
    }

    private inline fun guard(block: () -> Unit) {
        try {
            block()
        } catch (e: Exception) {
            Log.e(TAG, "Recording error; the call is not affected", e)
        }
    }
}
