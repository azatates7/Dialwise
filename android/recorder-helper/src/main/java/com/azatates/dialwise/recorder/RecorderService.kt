package com.azatates.dialwise.recorder

import android.Manifest
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Binder
import android.os.IBinder
import android.os.ParcelFileDescriptor

/**
 * Rehberim görüşme kaydederken buna bağlanır. Ses, Rehberim'in açtığı dosyaya yazılır; burada kopyası kalmaz.
 * Ön plan servisi değildir: bağlanan Rehberim'in ön plan önceliğini ve mikrofon hakkını kullanır.
 */
class RecorderService : Service() {

    private val recorder by lazy { MicRecorder(this) }

    private val binder = object : IRecorder.Stub() {
        override fun isReady(): Boolean {
            checkCaller()
            return isSetUp(this@RecorderService)
        }

        override fun start(output: ParcelFileDescriptor): Boolean {
            // Dosya başlatma başarısız olsa da burada kapatılır.
            output.use {
                checkCaller()
                return recorder.start(it)
            }
        }

        override fun hasSound(): Boolean {
            checkCaller()
            return recorder.hasSound()
        }

        override fun isSilenced(): Boolean {
            checkCaller()
            return recorder.isSilenced()
        }

        override fun stop(): Long {
            checkCaller()
            return recorder.stop()
        }
    }

    override fun onBind(intent: Intent?): IBinder = binder

    /** Rehberim kapanır veya çökerse mikrofon açık kalmaz. */
    override fun onUnbind(intent: Intent?): Boolean {
        recorder.stop()
        return false
    }

    override fun onDestroy() {
        recorder.stop()
        super.onDestroy()
    }

    /** Başka bir uygulama bu servisle gizlice kayıt yapamasın. */
    private fun checkCaller() {
        val same = packageManager.checkSignatures(Binder.getCallingUid(), applicationInfo.uid)
        if (same != PackageManager.SIGNATURE_MATCH) throw SecurityException("Caller has a different signature")
    }

    companion object {
        fun hasMicPermission(context: Context): Boolean =
            context.checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED

        fun isSetUp(context: Context): Boolean = hasMicPermission(context) && MicAccessService.isOn(context)
    }
}
