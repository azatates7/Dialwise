package com.azatates.dialwise.modules

import android.Manifest
import android.annotation.SuppressLint
import android.app.KeyguardManager
import android.content.Intent
import android.content.pm.PackageManager
import android.media.AudioManager
import android.media.ToneGenerator
import android.net.Uri
import android.os.Bundle
import android.telecom.PhoneAccount
import android.telecom.TelecomManager
import android.util.Log
import androidx.core.content.ContextCompat
import com.azatates.dialwise.MainActivity
import com.azatates.dialwise.specs.NativeCallControlSpec
import com.azatates.dialwise.telecom.AudioInfo
import com.azatates.dialwise.telecom.CallInfo
import com.azatates.dialwise.telecom.CallManager
import com.azatates.dialwise.telecom.EmergencyNumbers
import com.azatates.dialwise.telecom.InCallActivity
import com.azatates.dialwise.telecom.Redial
import com.azatates.dialwise.telecom.RedialPlan
import com.azatates.dialwise.telecom.SimAccounts
import com.azatates.dialwise.telecom.SimCountry
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.UiThreadUtil
import com.facebook.react.bridge.WritableArray
import com.facebook.react.bridge.WritableMap

class CallControlModule(reactContext: ReactApplicationContext) :
    NativeCallControlSpec(reactContext), CallManager.Listener {

    init {
        CallManager.addListener(this)
    }

    override fun invalidate() {
        CallManager.removeListener(this)
        toneGenerator?.release()
        toneGenerator = null
        super.invalidate()
    }

    private val telecom: TelecomManager
        // Telefon özelliği olan her cihazda bulunur; uygulama yalnızca telefonlara kurulabiliyor.
        get() = reactApplicationContext.getSystemService(TelecomManager::class.java)!!

    /** Call nesnesi metotları ana thread'de çağrılır (callback'ler de ana thread'e kayıtlı). */
    private fun ui(block: () -> Unit) {
        UiThreadUtil.runOnUiThread { block() }
    }

    private fun hasPermission(permission: String): Boolean =
        ContextCompat.checkSelfPermission(reactApplicationContext, permission) == PackageManager.PERMISSION_GRANTED

    // ---- Komutlar ----

    override fun placeCall(number: String, accountId: String?, promise: Promise) {
        if (!hasPermission(Manifest.permission.CALL_PHONE)) {
            promise.reject("E_PERMISSION", "CALL_PHONE permission is not granted")
            return
        }
        val extras = Bundle()
        accountId?.let { SimAccounts.parse(it) }?.let {
            extras.putParcelable(TelecomManager.EXTRA_PHONE_ACCOUNT_HANDLE, it)
        }
        try {
            telecom.placeCall(Uri.fromParts("tel", number, null), extras)
            promise.resolve(null)
        } catch (e: SecurityException) {
            promise.reject("E_PERMISSION", e.message, e)
        }
    }

    @SuppressLint("MissingPermission") // İkisi de aşağıda denetleniyor.
    override fun callVoicemail(accountId: String?, promise: Promise) {
        if (!hasPermission(Manifest.permission.CALL_PHONE) || !hasPermission(Manifest.permission.READ_PHONE_STATE)) {
            promise.reject("E_PERMISSION", "Phone permissions are not granted")
            return
        }
        val account = accountId?.let(SimAccounts::parse)
        try {
            if (telecom.getVoiceMailNumber(account).isNullOrEmpty()) {
                promise.resolve(false)
                return
            }
            val extras = Bundle()
            account?.let { extras.putParcelable(TelecomManager.EXTRA_PHONE_ACCOUNT_HANDLE, it) }
            telecom.placeCall(Uri.fromParts(PhoneAccount.SCHEME_VOICEMAIL, "", null), extras)
            promise.resolve(true)
        } catch (e: SecurityException) {
            promise.reject("E_PERMISSION", e.message, e)
        }
    }

    override fun answer(callId: String) = ui { CallManager.answer(callId) }

    override fun endAndAnswer(callId: String) = ui { CallManager.endAndAnswer(callId) }

    override fun reject(callId: String) = ui { CallManager.reject(callId) }

    override fun rejectWithMessage(callId: String, message: String) = ui { CallManager.reject(callId, message) }

    override fun hangup(callId: String) = ui { CallManager.hangup(callId) }

    override fun addCall() = ui {
        val context = reactApplicationContext
        val open = {
            context.startActivity(
                Intent(Intent.ACTION_VIEW, Uri.parse("tel:"), context, MainActivity::class.java)
                    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
            )
        }
        val activity = context.currentActivity
        val keyguard = context.getSystemService(KeyguardManager::class.java)
        if (activity != null && keyguard?.isKeyguardLocked == true) {
            keyguard.requestDismissKeyguard(
                activity,
                object : KeyguardManager.KeyguardDismissCallback() {
                    override fun onDismissSucceeded() = open()
                },
            )
        } else {
            open()
        }
    }

    override fun merge(callId: String) = ui { CallManager.merge(callId) }

    override fun split(callId: String) = ui { CallManager.split(callId) }

    override fun continuePostDial(callId: String, send: Boolean) = ui { CallManager.continuePostDial(callId, send) }

    override fun showInCall() = ui {
        if (CallManager.activeCalls().isNotEmpty()) {
            reactApplicationContext.startActivity(InCallActivity.intent(reactApplicationContext))
        }
    }

    override fun hold(callId: String, on: Boolean) = ui { CallManager.hold(callId, on) }

    override fun selectPhoneAccount(callId: String, accountId: String) {
        val handle = SimAccounts.parse(accountId) ?: return
        ui { CallManager.selectPhoneAccount(callId, handle) }
    }

    override fun setMuted(muted: Boolean) = ui { CallManager.setMuted(muted) }

    override fun setAudioRoute(route: String) = ui { CallManager.setAudioRoute(route) }

    override fun playDtmf(callId: String, digit: String) {
        val c = digit.firstOrNull() ?: return
        ui { CallManager.playDtmf(callId, c) }
    }

    override fun stopDtmf(callId: String) = ui { CallManager.stopDtmf(callId) }

    // ---- Tuş takımı ----

    private var toneGenerator: ToneGenerator? = null

    override fun playKeyTone(digit: String) = ui {
        val tone = KEYS.indexOf(digit.firstOrNull() ?: ' ')
        val audio = reactApplicationContext.getSystemService(AudioManager::class.java)
        if (tone >= 0 && audio?.ringerMode == AudioManager.RINGER_MODE_NORMAL) {
            try {
                val generator = toneGenerator
                    ?: ToneGenerator(AudioManager.STREAM_DTMF, TONE_VOLUME).also { toneGenerator = it }
                generator.startTone(tone, TONE_MS)
            } catch (e: RuntimeException) {
                // Ses donanımı meşgulse ToneGenerator oluşturulamayabiliyor; ses olmadan devam edilir.
                Log.w(NAME, "Key tone failed", e)
            }
        }
    }

    override fun isEmergencyNumber(number: String): Boolean =
        EmergencyNumbers.contains(reactApplicationContext, number)

    override fun formatNumber(number: String): String =
        SimCountry.format(reactApplicationContext, number)

    // ---- Okuma ----

    override fun getActiveCalls(): WritableArray =
        Arguments.createArray().apply { CallManager.activeCalls().forEach { pushMap(it.toMap()) } }

    override fun getRedial(): WritableMap? = CallManager.redial?.toMap()

    override fun redialNow() = ui { Redial.dial(reactApplicationContext) }

    override fun cancelRedial() = ui { Redial.cancel() }

    override fun isLocked(): Boolean =
        reactApplicationContext.getSystemService(KeyguardManager::class.java)?.isKeyguardLocked == true

    override fun getAudioState(): WritableMap = CallManager.audioInfo().toMap()

    override fun getPhoneAccounts(promise: Promise) {
        val result = Arguments.createArray()
        for (handle in SimAccounts.list(reactApplicationContext)) {
            result.pushMap(
                Arguments.createMap().apply {
                    putString("id", SimAccounts.format(handle))
                    putString("label", telecom.getPhoneAccount(handle)?.label?.toString().orEmpty())
                },
            )
        }
        promise.resolve(result)
    }

    // ---- CallManager.Listener → JS event'leri ----

    override fun onCallAdded(info: CallInfo) = emitOnCallAdded(info.toMap())

    override fun onCallStateChanged(info: CallInfo) = emitOnCallStateChanged(info.toMap())

    override fun onCallRemoved(id: String) = emitOnCallRemoved(id)

    override fun onAudioStateChanged(audio: AudioInfo) = emitOnAudioStateChanged(audio.toMap())

    override fun onRedialChanged(plan: RedialPlan?) {
        plan?.let { emitOnRedial(it.toMap()) }
    }

    // ---- Dönüşümler ----

    private fun RedialPlan.toMap(): WritableMap = Arguments.createMap().apply {
        putString("number", number)
        putString("name", name)
        putInt("attempt", attempt)
        putInt("attempts", attempts)
        putDouble("dueAt", dueAt.toDouble())
    }

    private fun CallInfo.toMap(): WritableMap = Arguments.createMap().apply {
        putString("id", id)
        putString("number", number)
        putString("name", name)
        putString("state", state)
        putString("direction", direction)
        putDouble("connectTime", connectTime.toDouble())
        putBoolean("canHold", canHold)
        putBoolean("canText", canText)
        putBoolean("canMerge", canMerge)
        putBoolean("conference", conference)
        putString("parentId", parentId)
        putInt("simSlot", simSlot)
        putString("simLabel", simLabel)
        putBoolean("canSplit", canSplit)
        putBoolean("canDrop", canDrop)
        putString("postDial", postDial)
    }

    private fun AudioInfo.toMap(): WritableMap = Arguments.createMap().apply {
        putBoolean("muted", muted)
        putString("route", route)
        putArray("supportedRoutes", Arguments.createArray().apply { supportedRoutes.forEach { pushString(it) } })
    }

    companion object {
        const val NAME = NativeCallControlSpec.NAME

        // Sıra ToneGenerator.TONE_DTMF_0…9, S (*), P (#) sabitleriyle aynı (0–11).
        private const val KEYS = "0123456789*#"
        private const val TONE_VOLUME = 80
        private const val TONE_MS = 120
    }
}