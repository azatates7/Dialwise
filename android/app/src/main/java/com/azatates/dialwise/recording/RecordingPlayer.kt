package com.azatates.dialwise.recording

import android.media.MediaPlayer
import android.os.Handler
import android.os.Looper
import java.io.File

/**
 * Tek seferde bir kaydı çalan MediaPlayer sarmalayıcı. CallRecorder projesinden taşındı.
 * Tüm MediaPlayer işlemleri ana thread'de yapılır; sonuç [result] ile bildirilir.
 */
class RecordingPlayer(private val onProgress: (Progress) -> Unit) {

    class Progress(val id: Long, val playing: Boolean, val positionMs: Int, val durationMs: Int)

    private val handler = Handler(Looper.getMainLooper())
    private var player: MediaPlayer? = null

    @Volatile
    var currentId: Long? = null
        private set

    private val progressTick = object : Runnable {
        override fun run() {
            val p = player ?: return
            if (!p.isPlaying) return
            emitProgress(p)
            handler.postDelayed(this, PROGRESS_INTERVAL_MS)
        }
    }

    /** Aynı kayıt duraklatılmış/bitmişse kaldığı yerden (bitmişse baştan) devam eder. */
    fun play(id: Long, file: File, result: (Throwable?) -> Unit) {
        handler.post {
            try {
                val existing = player
                if (existing != null && currentId == id) {
                    existing.start()
                } else {
                    releasePlayer()
                    val p = MediaPlayer()
                    p.setDataSource(file.absolutePath)
                    p.prepare()
                    p.setOnCompletionListener {
                        handler.removeCallbacks(progressTick)
                        emitProgress(it)
                    }
                    player = p
                    currentId = id
                    p.start()
                }
                handler.removeCallbacks(progressTick)
                handler.post(progressTick)
                result(null)
            } catch (e: Exception) {
                releasePlayer()
                result(e)
            }
        }
    }

    fun pause(result: (Throwable?) -> Unit = {}) {
        handler.post {
            try {
                player?.let {
                    if (it.isPlaying) it.pause()
                    handler.removeCallbacks(progressTick)
                    emitProgress(it)
                }
                result(null)
            } catch (e: Exception) {
                result(e)
            }
        }
    }

    fun seekTo(positionMs: Int, result: (Throwable?) -> Unit = {}) {
        handler.post {
            try {
                player?.let {
                    it.seekTo(positionMs)
                    emitProgress(it)
                }
                result(null)
            } catch (e: Exception) {
                result(e)
            }
        }
    }

    fun stop() {
        handler.post { releasePlayer() }
    }

    /** Yalnızca bu kayıt yüklüyse durdurur. */
    fun stop(id: Long) {
        handler.post { if (currentId == id) releasePlayer() }
    }

    private fun releasePlayer() {
        handler.removeCallbacks(progressTick)
        player?.release()
        player = null
        currentId = null
    }

    private fun emitProgress(p: MediaPlayer) {
        val id = currentId ?: return
        onProgress(Progress(id, p.isPlaying, p.currentPosition, p.duration))
    }

    companion object {
        private const val PROGRESS_INTERVAL_MS = 250L
    }
}
