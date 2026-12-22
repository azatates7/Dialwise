package com.azatates.dialwise.modules

import android.Manifest
import android.content.ClipData
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.util.Log
import androidx.core.content.ContextCompat
import androidx.core.content.FileProvider
import com.azatates.dialwise.contacts.ContactLookup
import com.azatates.dialwise.recording.CallLogMatcher
import com.azatates.dialwise.recording.RecordingController
import com.azatates.dialwise.recording.RecordingNotifications
import com.azatates.dialwise.recording.RecordingPlayer
import com.azatates.dialwise.recording.RecordingsDb
import com.azatates.dialwise.recording.StoredRecording
import com.azatates.dialwise.specs.NativeRecordingsSpec
import com.azatates.dialwise.telecom.AudioInfo
import com.azatates.dialwise.telecom.CallInfo
import com.azatates.dialwise.telecom.CallManager
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReadableArray
import com.facebook.react.bridge.ReadableMap
import com.facebook.react.bridge.UiThreadUtil
import com.facebook.react.bridge.WritableMap
import java.io.File
import java.util.concurrent.Executors

/** Görüşme kaydı komutları, kayıt listesi, oynatma ve paylaşma. */
class RecordingsModule(reactContext: ReactApplicationContext) :
    NativeRecordingsSpec(reactContext), RecordingController.Listener {

    private val executor = Executors.newSingleThreadExecutor()
    private val db get() = RecordingsDb.get(reactApplicationContext)

    private val player = RecordingPlayer { progress ->
        emitOnPlaybackProgress(
            Arguments.createMap().apply {
                putDouble("id", progress.id.toDouble())
                putBoolean("playing", progress.playing)
                putDouble("positionMs", progress.positionMs.toDouble())
                putDouble("durationMs", progress.durationMs.toDouble())
            },
        )
    }

    /** Dinlerken arama gelir veya yapılırsa oynatma duraklar. */
    private val callListener = object : CallManager.Listener {
        override fun onCallAdded(info: CallInfo) = player.pause()
        override fun onCallStateChanged(info: CallInfo) = Unit
        override fun onCallRemoved(id: String) = Unit
        override fun onAudioStateChanged(audio: AudioInfo) = Unit
    }

    init {
        RecordingController.addListener(this)
        CallManager.addListener(callListener)
        RecordingController.cleanUp(reactContext)
    }

    override fun invalidate() {
        RecordingController.removeListener(this)
        CallManager.removeListener(callListener)
        player.stop()
        executor.shutdown()
        super.invalidate()
    }

    // ---- Kayıt ----

    override fun startManual(callId: String, promise: Promise) {
        if (!RecordingController.hasMicPermission(reactApplicationContext)) {
            promise.reject("E_PERMISSION", "RECORD_AUDIO permission is not granted")
            return
        }
        UiThreadUtil.runOnUiThread {
            try {
                promise.resolve(RecordingController.start(callId))
            } catch (e: Exception) {
                promise.reject("E_RECORDER", e.message, e)
            }
        }
    }

    override fun stopManual(callId: String) {
        UiThreadUtil.runOnUiThread { RecordingController.stop(callId) }
    }

    override fun getRecordingCallId(): String? = RecordingController.recordingCallId

    override fun onRecordingChanged(callId: String?) {
        if (callId != null) emitOnRecordingStarted(callId) else emitOnRecordingStopped()
    }

    override fun onRecordingsChanged() = emitOnRecordingsChanged()

    // ---- Liste ----

    override fun list(query: ReadableMap, promise: Promise) = run(promise) {
        val direction = if (query.hasKey("direction")) query.getString("direction") else null
        val numbers = if (query.hasKey("numbers")) {
            query.getArray("numbers")?.toArrayList()?.filterIsInstance<String>()
        } else {
            null
        }
        val names = HashMap<String, String>()
        val page = db.all()
            .filter { direction == null || it.direction == direction }
            .filter { r -> numbers == null || numbers.any { CallLogMatcher.sameNumber(it, r.number) } }
            .drop(query.getInt("offset").coerceAtLeast(0))
            .take(query.getInt("limit").coerceIn(1, MAX_LIMIT))
        Arguments.createArray().apply { page.forEach { pushMap(toMap(it, names)) } }
    }

    override fun remove(ids: ReadableArray, promise: Promise) = run(promise) {
        val recordings = find(ids)
        recordings.forEach { player.stop(it.id) }
        val failed = recordings.count { !db.delete(it) }
        RecordingController.notifyChanged()
        check(failed == 0) { "$failed recordings could not be deleted" }
        null
    }

    override fun share(ids: ReadableArray, promise: Promise) = run(promise) {
        val context = reactApplicationContext
        val uris = find(ids).map { File(it.filePath) }.filter { it.exists() }
            .map { FileProvider.getUriForFile(context, "${context.packageName}.fileprovider", it) }
        check(uris.isNotEmpty()) { "No recording file to share" }
        val send = Intent(if (uris.size == 1) Intent.ACTION_SEND else Intent.ACTION_SEND_MULTIPLE).apply {
            type = "audio/mp4"
            if (uris.size == 1) {
                putExtra(Intent.EXTRA_STREAM, uris[0])
            } else {
                putParcelableArrayListExtra(Intent.EXTRA_STREAM, ArrayList<Uri>(uris))
            }
            // Okuma izninin seçiciden geçmesi için.
            clipData = ClipData.newRawUri(null, uris[0]).apply { uris.drop(1).forEach { addItem(ClipData.Item(it)) } }
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
        open(Intent.createChooser(send, null))
        null
    }

    override fun getStorageUsage(promise: Promise) = run(promise) {
        val all = db.all()
        Arguments.createMap().apply {
            putDouble("count", all.size.toDouble())
            putDouble("bytes", all.sumOf { it.sizeBytes }.toDouble())
        }
    }

    override fun cleanUp() = RecordingController.cleanUp(reactApplicationContext)

    // ---- Oynatma ----

    override fun play(id: Double, promise: Promise) = executor.execute {
        try {
            check(CallManager.activeCalls().isEmpty()) { "Recordings can't be played during a call" }
            val file = db.all().firstOrNull { it.id == id.toLong() }?.let { File(it.filePath) }
            check(file != null && file.exists()) { "Recording file is missing" }
            player.play(id.toLong(), file) { error ->
                if (error == null) promise.resolve(null) else promise.reject("E_PLAYER", error.message, error)
            }
        } catch (e: Exception) {
            promise.reject("E_PLAYER", e.message, e)
        }
    }

    override fun pause() = player.pause()

    override fun seekTo(positionMs: Double) = player.seekTo(positionMs.toInt())

    override fun stopPlayback(id: Double) = player.stop(id.toLong())

    // ---- Otomatik kayıt ----

    override fun getAutoRecordContacts(promise: Promise) = run(promise) {
        val ids = if (canReadContacts()) {
            db.autoRecordKeys().mapNotNull { ContactLookup.idOf(reactApplicationContext, it) }.distinct()
        } else {
            emptyList()
        }
        Arguments.createArray().apply { ids.forEach { pushDouble(it.toDouble()) } }
    }

    override fun setAutoRecordContact(contactId: Double, selected: Boolean, promise: Promise) = run(promise) {
        val id = contactId.toLong()
        if (selected) {
            db.addAutoRecordKey(checkNotNull(ContactLookup.keyOf(reactApplicationContext, id)) { "Contact not found" })
        } else {
            // Kişinin anahtarı seçildiğinden beri değişmiş olabilir.
            db.autoRecordKeys().filter { ContactLookup.idOf(reactApplicationContext, it) == id }
                .forEach { db.removeAutoRecordKey(it) }
        }
        null
    }

    override fun openNotificationSettings() {
        try {
            open(RecordingNotifications.settingsIntent(reactApplicationContext))
        } catch (e: Exception) {
            Log.w(NAME, "Could not open notification settings", e)
        }
    }

    // ---- Yardımcılar ----

    private fun run(promise: Promise, block: () -> Any?) = executor.execute {
        try {
            promise.resolve(block())
        } catch (e: Exception) {
            promise.reject("E_RECORDINGS", e.message, e)
        }
    }

    private fun find(ids: ReadableArray): List<StoredRecording> {
        val wanted = (0 until ids.size()).map { ids.getDouble(it).toLong() }.toSet()
        return db.all().filter { it.id in wanted }
    }

    private fun open(intent: Intent) {
        val activity = reactApplicationContext.currentActivity
        if (activity != null) {
            activity.startActivity(intent)
        } else {
            reactApplicationContext.startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
        }
    }

    private fun canReadContacts(): Boolean =
        ContextCompat.checkSelfPermission(reactApplicationContext, Manifest.permission.READ_CONTACTS) ==
            PackageManager.PERMISSION_GRANTED

    private fun toMap(recording: StoredRecording, names: HashMap<String, String>): WritableMap {
        val name = names.getOrPut(recording.number) {
            ContactLookup.find(reactApplicationContext, recording.number)?.name.orEmpty()
        }
        return Arguments.createMap().apply {
            putDouble("id", recording.id.toDouble())
            putString("number", recording.number)
            putString("name", name)
            putString("direction", recording.direction)
            putDouble("date", recording.startedAt.toDouble())
            putDouble("durationMs", recording.durationMs.toDouble())
            putDouble("sizeBytes", recording.sizeBytes.toDouble())
        }
    }

    companion object {
        const val NAME = NativeRecordingsSpec.NAME
        private const val MAX_LIMIT = 500
    }
}
