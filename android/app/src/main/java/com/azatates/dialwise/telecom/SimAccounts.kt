package com.azatates.dialwise.telecom

import android.Manifest
import android.annotation.SuppressLint
import android.content.ComponentName
import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import android.telecom.PhoneAccount
import android.telecom.PhoneAccountHandle
import android.telecom.TelecomManager
import android.telephony.SubscriptionManager
import android.telephony.TelephonyManager
import androidx.core.content.ContextCompat
import com.azatates.dialwise.modules.AppSettingsModule

data class SimInfo(val slot: Int, val label: String)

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

    /** Ayarlar'da seçilen SIM; seçim yoksa ve tek SIM varsa o. null: sistem karar verir. */
    fun preferred(context: Context): PhoneAccountHandle? {
        val accounts = list(context)
        val chosen = AppSettingsModule.json(context).optString("defaultSim")
        return accounts.firstOrNull { format(it) == chosen } ?: accounts.singleOrNull()
    }

    /** SIM hesabı → yuva numarası. Tek SIM varsa rozet gerekmediği için boş döner. */
    fun slots(context: Context): Map<PhoneAccountHandle, Int> {
        val accounts = list(context)
        if (accounts.size < 2) return emptyMap()
        return accounts.withIndex().associate { (index, handle) -> handle to (slotOf(context, handle) ?: (index + 1)) }
    }

    /** [slots] ve SIM'lerin telefonda verilen adları. */
    fun infos(context: Context): Map<PhoneAccountHandle, SimInfo> {
        val telecom = context.getSystemService(TelecomManager::class.java)
        return slots(context).mapValues { (handle, slot) ->
            SimInfo(slot, telecom?.getPhoneAccount(handle)?.label?.toString().orEmpty())
        }
    }

    @SuppressLint("MissingPermission")
    private fun slotOf(context: Context, handle: PhoneAccountHandle): Int? {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) return null
        val telephony = context.getSystemService(TelephonyManager::class.java) ?: return null
        val index = SubscriptionManager.getSlotIndex(telephony.getSubscriptionId(handle))
        return if (index >= 0) index + 1 else null
    }

    /** PhoneAccountHandle → "paket/sınıf|id" */
    fun format(handle: PhoneAccountHandle): String = "${handle.componentName.flattenToString()}|${handle.id}"

    fun parse(value: String): PhoneAccountHandle? {
        val separator = value.indexOf('|')
        if (separator <= 0) return null
        val component = ComponentName.unflattenFromString(value.substring(0, separator)) ?: return null
        return PhoneAccountHandle(component, value.substring(separator + 1))
    }
}
