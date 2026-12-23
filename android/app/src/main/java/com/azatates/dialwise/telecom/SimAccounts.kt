package com.azatates.dialwise.telecom

import android.Manifest
import android.annotation.SuppressLint
import android.content.Context
import android.content.pm.PackageManager
import android.telecom.PhoneAccount
import android.telecom.PhoneAccountHandle
import android.telecom.TelecomManager
import androidx.core.content.ContextCompat

/** Arama yapılabilen SIM'ler. */
object SimAccounts {

    /**
     * Sistem, internet araması uygulamalarının hesaplarını da aynı listede verir. Sayılsalardı
     * tek SIM'li telefonda da SIM sorulurdu. Hiç SIM yoksa eldeki hesaplar olduğu gibi döner.
     */
    @SuppressLint("MissingPermission")
    fun list(context: Context): List<PhoneAccountHandle> {
        if (ContextCompat.checkSelfPermission(context, Manifest.permission.READ_PHONE_STATE) !=
            PackageManager.PERMISSION_GRANTED
        ) {
            return emptyList()
        }
        val telecom = context.getSystemService(TelecomManager::class.java) ?: return emptyList()
        return try {
            val all = telecom.callCapablePhoneAccounts.orEmpty()
            all.filter {
                telecom.getPhoneAccount(it)?.hasCapabilities(PhoneAccount.CAPABILITY_SIM_SUBSCRIPTION) == true
            }.ifEmpty { all }
        } catch (_: SecurityException) {
            emptyList()
        }
    }
}
