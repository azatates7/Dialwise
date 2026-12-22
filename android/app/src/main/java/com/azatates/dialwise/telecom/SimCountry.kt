package com.azatates.dialwise.telecom

import android.content.Context
import android.telephony.TelephonyManager
import java.util.Locale

/** Numara biçimlendirmede kullanılan ülke: SIM, yoksa şebeke, o da yoksa cihazın bölgesi. */
object SimCountry {
    fun iso(context: Context): String {
        val telephony = context.getSystemService(TelephonyManager::class.java)
        return telephony?.simCountryIso.orEmpty()
            .ifEmpty { telephony?.networkCountryIso.orEmpty() }
            .ifEmpty { Locale.getDefault().country }
            .uppercase(Locale.ROOT)
    }
}
