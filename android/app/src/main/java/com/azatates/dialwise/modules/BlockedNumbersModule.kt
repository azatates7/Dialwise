package com.azatates.dialwise.modules

import android.app.role.RoleManager
import android.content.ContentValues
import android.provider.BlockedNumberContract
import android.provider.BlockedNumberContract.BlockedNumbers
import android.telephony.PhoneNumberUtils
import com.azatates.dialwise.contacts.ContactLookup
import com.azatates.dialwise.specs.NativeBlockedNumbersSpec
import com.azatates.dialwise.telecom.EmergencyNumbers
import com.azatates.dialwise.telecom.SimCountry
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReadableArray
import java.util.concurrent.Executors

/**
 * Android'in ortak engelleme listesi. Aramayı ve SMS'i sistem keser; uygulama kapalıyken de çalışır.
 * Listeye yalnızca varsayılan telefon (veya SMS) uygulaması erişebilir.
 */
class BlockedNumbersModule(reactContext: ReactApplicationContext) : NativeBlockedNumbersSpec(reactContext) {

    private val executor = Executors.newSingleThreadExecutor()
    private val context get() = reactApplicationContext

    override fun invalidate() {
        executor.shutdown()
        super.invalidate()
    }

    override fun list(promise: Promise) = run(promise) {
        val result = Arguments.createArray()
        context.contentResolver.query(
            BlockedNumbers.CONTENT_URI,
            arrayOf(BlockedNumbers.COLUMN_ORIGINAL_NUMBER),
            null,
            null,
            "${BlockedNumbers.COLUMN_ID} DESC",
        )?.use { c ->
            while (c.moveToNext()) {
                val number = c.getString(0) ?: continue
                result.pushMap(
                    Arguments.createMap().apply {
                        putString("number", number)
                        putString("name", nameOf(number))
                    },
                )
            }
        }
        result
    }

    override fun filterBlocked(numbers: ReadableArray, promise: Promise) = run(promise) {
        Arguments.createArray().apply {
            for (i in 0 until numbers.size()) {
                val number = numbers.getString(i)
                if (!number.isNullOrEmpty() && BlockedNumberContract.isBlocked(context, number)) pushString(number)
            }
        }
    }

    override fun block(number: String, promise: Promise) = run(promise) {
        when {
            EmergencyNumbers.contains(context, number) -> throw BlockError("E_EMERGENCY", "Emergency numbers can't be blocked")
            BlockedNumberContract.isBlocked(context, number) -> false
            else -> {
                val values = ContentValues().apply {
                    put(BlockedNumbers.COLUMN_ORIGINAL_NUMBER, number)
                    // Verilmezse sistem ülkeyi kendi tahmin eder; SIM'in ülkesi daha güvenilir.
                    PhoneNumberUtils.formatNumberToE164(number, SimCountry.iso(context))
                        ?.let { put(BlockedNumbers.COLUMN_E164_NUMBER, it) }
                }
                context.contentResolver.insert(BlockedNumbers.CONTENT_URI, values)
                    ?: throw BlockError("E_BLOCK", "The number was not added to the block list")
                true
            }
        }
    }

    override fun unblock(number: String, promise: Promise) = run(promise) {
        BlockedNumberContract.unblock(context, number)
        null
    }

    private class BlockError(val code: String, message: String) : Exception(message)

    private fun run(promise: Promise, block: () -> Any?) {
        val isDefault = context.getSystemService(RoleManager::class.java)?.isRoleHeld(RoleManager.ROLE_DIALER) == true
        if (!isDefault) {
            promise.reject("E_NOT_DEFAULT", "The app is not the default dialer")
            return
        }
        executor.execute {
            try {
                promise.resolve(block())
            } catch (e: BlockError) {
                promise.reject(e.code, e.message, e)
            } catch (e: Exception) {
                promise.reject("E_BLOCK", e.message, e)
            }
        }
    }

    private fun nameOf(number: String): String = try {
        ContactLookup.find(context, number)?.name.orEmpty()
    } catch (_: Exception) {
        "" // Ad okunamasa da numara listede görünmeli.
    }

    companion object {
        const val NAME = NativeBlockedNumbersSpec.NAME
    }
}
