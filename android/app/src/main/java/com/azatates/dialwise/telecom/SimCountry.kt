package com.azatates.dialwise.telecom

import android.content.Context
import android.telephony.PhoneNumberUtils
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

    /** Gösterim için; biçimlendirilemeyen numara ve sonundaki dahili numara olduğu gibi kalır. */
    fun format(context: Context, number: String): String {
        val main = PostDial.main(number)
        return (PhoneNumberUtils.formatNumber(main, iso(context)) ?: main) + PostDial.rest(number)
    }
}
