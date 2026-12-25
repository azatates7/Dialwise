package com.azatates.dialwise.modules

import android.content.Context
import android.content.SharedPreferences
import android.view.HapticFeedbackConstants
import com.azatates.dialwise.AppTheme
import com.azatates.dialwise.BuildConfig
import com.azatates.dialwise.specs.NativeAppSettingsSpec
import com.facebook.react.bridge.ReactApplicationContext
import org.json.JSONException
import org.json.JSONObject

class AppSettingsModule(reactContext: ReactApplicationContext) : NativeAppSettingsSpec(reactContext) {

    private val prefs = prefs(reactContext)

    override fun getString(key: String): String? = prefs.getString(key, null)

    override fun setString(key: String, value: String) {
        prefs.edit().putString(key, value).apply()
        if (key == KEY_SETTINGS) reactApplicationContext.runOnUiQueueThread { AppTheme.apply(reactApplicationContext) }
    }

    override fun getVersion(): String = BuildConfig.VERSION_NAME

    override fun tick() {
        val activity = reactApplicationContext.currentActivity ?: return
        activity.runOnUiThread {
            activity.window.decorView.performHapticFeedback(HapticFeedbackConstants.CLOCK_TICK)
        }
    }

    companion object {
        const val NAME = NativeAppSettingsSpec.NAME

        /** src/store/settings.ts tüm ayarları bu anahtarda JSON olarak tutar. */
        const val KEY_SETTINGS = "settings"

        /** Kayıtlı ayarlar. Yalnızca değiştirilmiş olanlar bulunur; bozuksa boş döner. */
        fun json(context: Context): JSONObject = try {
            JSONObject(prefs(context).getString(KEY_SETTINGS, null) ?: "{}")
        } catch (_: JSONException) {
            JSONObject()
        }

        fun prefs(context: Context): SharedPreferences =
            context.getSharedPreferences("settings", Context.MODE_PRIVATE)
    }
}
