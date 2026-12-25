package com.azatates.dialwise.recorder

import android.content.Context
import android.media.AudioDeviceInfo
import android.media.AudioManager
import android.media.MediaRecorder
import android.os.Build
import android.os.ParcelFileDescriptor
import android.os.SystemClock
import android.util.Log

/** Mikrofondan tek kayıt. Binder iş parçacıklarından çağrıldığı için kilitlidir. */
class MicRecorder(private val context: Context) {

    private var recorder: MediaRecorder? = null
    private var startedAt = 0L
    private var sound = false

    @Synchronized
    fun start(output: ParcelFileDescriptor): Boolean {
        if (recorder != null) return false
        val r = create()
        return try {
            // Android görüşme sırasında erişilebilirlik servisine yalnızca bu kaynakta ses verir
            // (AudioPolicyService::updateActiveClients_l).
            r.setAudioSource(MediaRecorder.AudioSource.VOICE_RECOGNITION)
            r.setOutputFormat(MediaRecorder.OutputFormat.MPEG_4)
            r.setAudioEncoder(MediaRecorder.AudioEncoder.AAC)
            r.setAudioChannels(1)
            r.setAudioSamplingRate(16_000)
            r.setAudioEncodingBitRate(64_000)
            r.setOutputFile(output.fileDescriptor)
            preferBuiltInMic(r)
            r.prepare()
            r.start()
            recorder = r
            startedAt = SystemClock.elapsedRealtime()
            sound = false
            true
        } catch (e: Exception) {
            Log.w(TAG, "Could not start recording", e)
            r.release()
            false
        }
    }

    /** Kapatılan mikrofon tam sıfır verir, sessiz oda vermez. */
    @Synchronized
    fun hasSound(): Boolean {
        if (!sound) sound = (recorder?.maxAmplitude ?: 0) > 0
        return sound
    }

    @Synchronized
    fun isSilenced(): Boolean = recorder?.activeRecordingConfiguration?.isClientSilenced == true

    @Synchronized
    fun stop(): Long {
        val r = recorder ?: return -1
        recorder = null
        val duration = SystemClock.elapsedRealtime() - startedAt
        return try {
            r.stop()
            duration
        } catch (e: RuntimeException) {
            // start()'tan hemen sonra durdurulursa kullanılabilir dosya oluşmaz.
            Log.w(TAG, "Could not finish recording", e)
            -1
        } finally {
            r.release()
        }
    }

    /** Bluetooth kulaklığın mikrofonunu görüşme kullanır; kayıt telefonunkini ister. */
    private fun preferBuiltInMic(r: MediaRecorder) {
        val audio = context.getSystemService(AudioManager::class.java) ?: return
        audio.getDevices(AudioManager.GET_DEVICES_INPUTS)
            .firstOrNull { it.type == AudioDeviceInfo.TYPE_BUILTIN_MIC }
            ?.let { r.setPreferredDevice(it) }
    }

    @Suppress("DEPRECATION")
    private fun create(): MediaRecorder =
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) MediaRecorder(context) else MediaRecorder()

    private companion object {
        const val TAG = "MicRecorder"
    }
}
