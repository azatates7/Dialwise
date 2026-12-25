package com.azatates.dialwise.telecom

/** Gelen arama tek yerde gösterilir: ya arama ekranı ya da üstten inen bildirim. */
object IncomingAlert {
    /** screenFailed: telefon kilitliyken arama ekranı açılmak istendi ama görünmedi. */
    fun needsBanner(visible: Boolean, locked: Boolean, screenFailed: Boolean): Boolean =
        !visible && (!locked || screenFailed)
}
