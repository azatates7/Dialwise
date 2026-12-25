package com.azatates.dialwise

import android.content.Context
import androidx.appcompat.app.AppCompatDelegate
import com.azatates.dialwise.modules.AppSettingsModule

/**
 * Ayarlar'daki tema seçimi (src/store/settings.ts, theme). Varsayılan "system": telefonun teması kullanılır.
 * JS kendi renklerini kendisi seçer; burası açılış zemini ve sistem pencereleri (uyarı, saat seçimi) içindir.
 */
object AppTheme {

    /** Ana thread'de çağrılır. */
    fun apply(context: Context) = AppCompatDelegate.setDefaultNightMode(
        when (AppSettingsModule.json(context).optString("theme")) {
            "light" -> AppCompatDelegate.MODE_NIGHT_NO
            "dark" -> AppCompatDelegate.MODE_NIGHT_YES
            else -> AppCompatDelegate.MODE_NIGHT_FOLLOW_SYSTEM
        },
    )
}
