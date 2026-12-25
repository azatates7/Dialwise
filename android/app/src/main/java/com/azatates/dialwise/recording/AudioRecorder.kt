package com.azatates.dialwise.recording

import java.io.File

/** Görüşmeyi dosyaya kaydeden taraf: bu uygulama (CallRecorder) veya yardımcı (HelperRecorder). */
interface AudioRecorder {

    data class Result(val file: File, val source: String, val durationMs: Long)

    /** Kaydı başlatır; başlatılamazsa false döner. */
    fun start(output: File): Boolean

    /** Kaydı durdurur. Kayıt yoksa veya dosya bozuksa null döner (dosya silinir). */
    fun stop(): Result?

    /** Kayıtta şimdiye kadar hiç ses duyuldu mu. Kapatılan mikrofon tam sıfır verir, sessiz oda vermez. */
    fun hasSound(): Boolean

    /** Sistem şu an mikrofonu bu kayda kapatmış mı (Android 10+ arama kısıtı). Bilinmiyorsa null. */
    fun isSilenced(): Boolean?
}
