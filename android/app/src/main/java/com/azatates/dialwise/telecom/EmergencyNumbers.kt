package com.azatates.dialwise.telecom

import android.content.Context
import android.telephony.TelephonyManager
import android.util.Log

object EmergencyNumbers {
    /** Denetlenemezse false. */
    fun contains(context: Context, number: String): Boolean = try {
        number.isNotEmpty() && context.getSystemService(TelephonyManager::class.java)?.isEmergencyNumber(number) == true
    } catch (e: RuntimeException) {
        Log.w("EmergencyNumbers", "Emergency number check failed", e)
        false
    }
}
