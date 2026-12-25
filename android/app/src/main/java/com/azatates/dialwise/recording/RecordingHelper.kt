package com.azatates.dialwise.recording

import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.ServiceConnection
import android.content.pm.PackageManager
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.ParcelFileDescriptor
import android.util.Log
import com.azatates.dialwise.recorder.IRecorder
import java.io.File

/**
 * Ayrı kurulan kayıt yardımcısı (docs/recorder-helper.md). Android görüşme sırasında mikrofonu bu uygulamaya
 * kapatır, erişilebilirlik servisi açık olan yardımcıya kapatmaz.
 */
object RecordingHelper {

    const val PACKAGE = "com.azatates.dialwise.recorder"
    private const val SERVICE = "$PACKAGE.RecorderService"
    private const val CONNECT_TIMEOUT_MS = 3_000L

    /** Kurulu ve bizim imzamızı taşıyor mu; aynı adlı başka bir uygulamaya kayıt verilmez. */
    fun isInstalled(context: Context): Boolean =
        context.packageManager.checkSignatures(context.packageName, PACKAGE) == PackageManager.SIGNATURE_MATCH

    /**
     * Yardımcıya bağlanır. onResult ana thread'de bir kez çağrılır; bağlanılamazsa null alır.
     * Dönen bağlantı iş bitince kapatılmalıdır; kapatılınca onResult artık çağrılmaz.
     */
    fun connect(context: Context, onResult: (IRecorder?) -> Unit): Connection =
        Connection(context.applicationContext, onResult).also { it.open() }

    class Connection internal constructor(private val context: Context, private var onResult: ((IRecorder?) -> Unit)?) :
        ServiceConnection {

        private val handler = Handler(Looper.getMainLooper())
        private var bound = false
        private val timeout = Runnable { deliver(null) }

        internal fun open() {
            val intent = Intent().setComponent(ComponentName(PACKAGE, SERVICE))
            // Yardımcı, kayıt süresince bu uygulamanın ön plan önceliğini ve mikrofon hakkını kullanır.
            val flags = Context.BIND_AUTO_CREATE or Context.BIND_IMPORTANT or Context.BIND_INCLUDE_CAPABILITIES
            bound = try {
                context.bindService(intent, this, flags)
            } catch (e: SecurityException) {
                Log.w(RecordingController.TAG, "Could not bind to the helper", e)
                false
            }
            handler.postDelayed(timeout, if (bound) CONNECT_TIMEOUT_MS else 0)
        }

        fun close() {
            onResult = null
            handler.removeCallbacks(timeout)
            if (bound) context.unbindService(this)
            bound = false
        }

        override fun onServiceConnected(name: ComponentName?, service: IBinder?) =
            deliver(IRecorder.Stub.asInterface(service))

        override fun onServiceDisconnected(name: ComponentName?) = Unit

        private fun deliver(remote: IRecorder?) {
            handler.removeCallbacks(timeout)
            val callback = onResult ?: return
            onResult = null
            callback(remote)
        }
    }
}

/** Yardımcının yaptığı kayıt. Ses doğrudan bu uygulamanın dosyasına yazılır. */
class HelperRecorder(private val remote: IRecorder) : AudioRecorder {

    private var file: File? = null

    override fun start(output: File): Boolean = try {
        file = output
        val mode = ParcelFileDescriptor.MODE_CREATE or ParcelFileDescriptor.MODE_TRUNCATE or
            ParcelFileDescriptor.MODE_READ_WRITE
        val started = remote.isReady && ParcelFileDescriptor.open(output, mode).use { remote.start(it) }
        if (!started) output.delete()
        started
    } catch (e: Exception) {
        Log.w(RecordingController.TAG, "The helper could not start recording", e)
        output.delete()
        false
    }

    override fun stop(): AudioRecorder.Result? {
        val output = file ?: return null
        val duration = ask(-1L) { remote.stop() }
        if (duration >= 0) return AudioRecorder.Result(output, "HELPER", duration)
        output.delete()
        return null
    }

    override fun hasSound(): Boolean = ask(false) { remote.hasSound() }

    override fun isSilenced(): Boolean? = ask(null) { remote.isSilenced }

    /** Yardımcı kayıt sırasında kapanırsa arama etkilenmez. */
    private fun <T> ask(fallback: T, block: () -> T): T = try {
        block()
    } catch (e: Exception) {
        Log.w(RecordingController.TAG, "The helper stopped responding", e)
        fallback
    }
}
