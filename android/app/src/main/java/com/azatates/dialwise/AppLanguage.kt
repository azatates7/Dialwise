package com.azatates.dialwise

import android.content.Context
import android.content.res.Configuration
import com.azatates.dialwise.modules.AppSettingsModule
import org.json.JSONObject
import java.util.Locale

/**
 * Ayarlar'daki dil seçimi (src/store/settings.ts, language). Varsayılan "system": sistem dili kullanılır.
 * JS kendi metinlerini kendisi seçer; burası bildirimler ve rehber sıralaması içindir.
 */
object AppLanguage {

    /** Kullanıcının seçtiği dil; sistemi takip ediyorsa null. */
    private fun chosen(context: Context): String? {
        val json = AppSettingsModule.prefs(context).getString(AppSettingsModule.KEY_SETTINGS, null) ?: return null
        return try {
            JSONObject(json).optString("language").takeIf { it == "tr" || it == "en" }
        } catch (_: Exception) {
            null // Bozuk ayar arama bildirimini engellemesin.
        }
    }

    fun isTurkish(context: Context): Boolean = (chosen(context) ?: Locale.getDefault().language) == "tr"

    /** Metinleri seçilen dilde veren context. */
    fun localized(context: Context): Context {
        val language = chosen(context) ?: return context
        val configuration = Configuration(context.resources.configuration)
        configuration.setLocale(Locale.forLanguageTag(language))
        return context.createConfigurationContext(configuration)
    }
}
