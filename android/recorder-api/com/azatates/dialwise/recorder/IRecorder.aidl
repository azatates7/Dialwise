package com.azatates.dialwise.recorder;

import android.os.ParcelFileDescriptor;

/** Rehberim ile kayıt yardımcısı arasındaki arayüz. İki uygulama da bu dosyadan derlenir. */
interface IRecorder {
    /** Mikrofon izni verilmiş ve erişilebilirlik servisi açık mı. */
    boolean isReady();

    /** Kaydı verilen dosyaya başlatır; başlatılamazsa false. */
    boolean start(in ParcelFileDescriptor output);

    /** Kayıtta şimdiye kadar hiç ses duyuldu mu. */
    boolean hasSound();

    /** Sistem mikrofonu şu an kayda kapatmış mı. */
    boolean isSilenced();

    /** Kaydı bitirir. Süre (ms); dosya kullanılamıyorsa -1. */
    long stop();
}
