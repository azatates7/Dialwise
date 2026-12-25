package com.azatates.dialwise.telecom

import android.graphics.Bitmap
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.telecom.Call
import android.telecom.CallAudioState
import android.telecom.DisconnectCause
import android.provider.ContactsContract.CommonDataKinds.Phone
import android.telecom.PhoneAccount
import android.telecom.PhoneAccountHandle
import android.telecom.VideoProfile
import android.util.Log
import com.azatates.dialwise.AppLanguage
import com.azatates.dialwise.R
import com.azatates.dialwise.contacts.ContactLookup
import com.azatates.dialwise.modules.AppSettingsModule
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.CopyOnWriteArraySet
import java.util.concurrent.Executors

/** JS'e gönderilen çağrı bilgisi. */
data class CallInfo(
    val id: String,
    val number: String,
    /** Rehberdeki ad. Kayıtlı değilse veya henüz bulunmadıysa boş. */
    val name: String,
    val state: String,
    val direction: String,
    val connectTime: Long,
    val canHold: Boolean,
    /** Arama SMS gönderilerek reddedilebilir mi (SMS'i sistem gönderir). */
    val canText: Boolean,
    /** Bekleyen aramayla tek görüşmede birleştirilebilir mi (operatör izin veriyorsa). */
    val canMerge: Boolean,
    /** Birleştirilmiş görüşme. Numarası yoktur; katılımcılar parentId'si bu olan çağrılardır. */
    val conference: Boolean,
    /** İçinde olduğu birleştirilmiş görüşme; yoksa boş. */
    val parentId: String,
    /** Aramanın SIM yuvası; tek SIM'de veya bilinmiyorsa 0. */
    val simSlot: Int,
    /** SIM'in telefonda verilen adı; simSlot 0 ise boş. */
    val simLabel: String,
    /** Birleştirilmiş görüşmedeki kişi: ayrılıp özel konuşulabilir mi, tek başına çıkarılabilir mi. */
    val canSplit: Boolean,
    val canDrop: Boolean,
    /** Numaranın devamında gönderilmek için onay bekleyen rakamlar (dahili numara); yoksa boş. */
    val postDial: String,
)

/** Bildirimde gösterilen rehber bilgisi. */
class CallerInfo(
    /** "Cep", "İş"… */
    val label: String,
    val photo: Bitmap?,
)

/** Listeden çıkan bir arama. */
data class EndedCall(
    val number: String,
    val name: String,
    val incoming: Boolean,
    /** Kullanıcı reddetti: ekrandan, bildirimden veya kulaklıktan. */
    val rejected: Boolean,
    /** Giden arama gerçekten çevrildi (SIM seçiminde vazgeçilmedi). */
    val dialed: Boolean,
    /** Görüşme süresi. Hiç bağlanmadıysa 0. */
    val durationMs: Long,
    /** Giden arama, karşı hat meşgul olduğu için bağlanmadı. */
    val busy: Boolean,
    /** Aramanın yapıldığı SIM. */
    val account: PhoneAccountHandle?,
)

data class AudioInfo(
    val muted: Boolean,
    val route: String,
    val supportedRoutes: List<String>,
)

/**
 * Aktif çağrıların tek doğru kaynağı. PhoneInCallService çağrıları buraya bildirir,
 * CallControlModule buradan okur ve komut gönderir. JS çalışmıyorken de durumu tutar.
 */
object CallManager {

    interface Listener {
        fun onCallAdded(info: CallInfo)
        fun onCallStateChanged(info: CallInfo)
        fun onCallRemoved(id: String)
        fun onAudioStateChanged(audio: AudioInfo)

        /** onCallRemoved'dan önce gelir. */
        fun onCallEnded(call: EndedCall) = Unit

        /** Meşgul numara için geri sayım başladı (null: vazgeçildi). */
        fun onRedialChanged(plan: RedialPlan?) = Unit

        /** Arama ekranı göründü veya kapandı. */
        fun onScreenVisibleChanged(visible: Boolean) = Unit
    }

    private val mainHandler = Handler(Looper.getMainLooper())
    private val listeners = CopyOnWriteArraySet<Listener>()
    private val calls = LinkedHashMap<String, Call>()
    private val callbacks = HashMap<String, Call.Callback>()
    private var nextId = 1

    private val rejected = HashSet<String>()
    private val dialed = HashSet<String>()
    private val postDials = ConcurrentHashMap<String, String>()

    /** "Sonlandır ve cevapla": süren görüşme bitince cevaplanacak çağrı. */
    private var pendingAnswer: String? = null

    /** Son biten arama. */
    var lastEnded: EndedCall? = null
        private set
    var redial: RedialPlan? = null
        private set

    private class NameLookup(val number: String, val name: String, val info: CallerInfo? = null)

    /** Çağrı id'si → aranan numara ve bulunan ad. Yalnızca ana thread'de yazılır. */
    private val names = ConcurrentHashMap<String, NameLookup>()

    @Volatile
    private var sims: Map<PhoneAccountHandle, SimInfo>? = null
    private val lookupExecutor = Executors.newSingleThreadExecutor()

    /** Bağlı InCallService. Mute ve ses yönlendirme için gerekli. */
    var service: PhoneInCallService? = null
        internal set

    private var lastAudio: CallAudioState? = null

    /** Kullanıcı bu görüşmede Bluetooth'u panelden kendisi seçti; "Bluetooth kullanma" ayarı karışmaz. */
    private var bluetoothChosen = false
    private var bluetoothAvoided = 0

    /** Arama ekranı (InCallActivity) şu an görünüyor mu. */
    var screenVisible = false
        internal set(value) {
            if (field == value) return
            field = value
            listeners.forEach { it.onScreenVisibleChanged(value) }
        }

    fun addListener(listener: Listener) {
        listeners.add(listener)
    }

    fun removeListener(listener: Listener) {
        listeners.remove(listener)
    }

    // ---- PhoneInCallService'ten gelenler (ana thread) ----

    @Synchronized
    internal fun onCallAdded(call: Call) {
        val id = "call-${nextId++}"
        calls[id] = call
        val callback = object : Call.Callback() {
            override fun onStateChanged(call: Call, state: Int) {
                selectOnlySim(call, state)
                markDialed(id, state)
                val info = toInfo(id, call)
                listeners.forEach { it.onCallStateChanged(info) }
                avoidBluetooth()
                answerPending()
            }

            override fun onDetailsChanged(call: Call, details: Call.Details) {
                // Numara bazı aramalarda çağrı eklendikten sonra geliyor.
                resolveName(id, call)
                publish(id, call)
            }

            override fun onPostDialWait(call: Call, remainingPostDialSequence: String) {
                postDials[id] = remainingPostDialSequence
                publish(id, call)
            }

            override fun onParentChanged(call: Call, parent: Call?) = publish(id, call)

            override fun onChildrenChanged(call: Call, children: List<Call>) = publishChildren(call)

            override fun onConferenceableCallsChanged(call: Call, conferenceableCalls: List<Call>) = publish(id, call)
        }
        callbacks[id] = callback
        call.registerCallback(callback, mainHandler)
        redial = null
        markDialed(id, stateOf(call))
        val info = toInfo(id, call)
        listeners.forEach { it.onCallAdded(info) }
        publishChildren(call)
        selectOnlySim(call, stateOf(call))
        resolveName(id, call)
    }

    @Synchronized
    internal fun onCallRemoved(call: Call) {
        val id = idOf(call) ?: return
        callbacks.remove(id)?.let { call.unregisterCallback(it) }
        val ended = endedCall(id, call)
        lastEnded = ended
        calls.remove(id)
        names.remove(id)
        postDials.remove(id)
        if (calls.isEmpty()) sims = null
        rejected.remove(id)
        dialed.remove(id)
        if (pendingAnswer == id) pendingAnswer = null
        if (calls.isEmpty()) {
            bluetoothChosen = false
            bluetoothAvoided = 0
        }
        listeners.forEach { it.onCallEnded(ended) }
        listeners.forEach { it.onCallRemoved(id) }
        answerPending()
    }

    internal fun onAudioStateChanged(state: CallAudioState?) {
        lastAudio = state
        val audio = audioInfo()
        listeners.forEach { it.onAudioStateChanged(audio) }
        avoidBluetooth()
    }

    /**
     * "Görüşmede Bluetooth'u otomatik kapat" ayarı: ses Bluetooth'a geçtiyse telefona (kablolu kulaklık takılıysa ona)
     * alınır. Telefonun Bluetooth'u ve cihaz bağlantısı açık kalır. Zil çalarken karışılmaz.
     */
    @Suppress("DEPRECATION")
    private fun avoidBluetooth() {
        val service = service ?: return
        if (lastAudio?.route != CallAudioState.ROUTE_BLUETOOTH || bluetoothChosen) return
        // Sistem sesi sürekli geri alırsa karşılıklı geçiş sonsuza dek sürmesin.
        if (bluetoothAvoided >= MAX_BLUETOOTH_AVOIDED || calls.values.none { stateOf(it) in FOREGROUND }) return
        if (!AppSettingsModule.json(service).optBoolean("avoidBluetooth", false)) return
        bluetoothAvoided++
        service.setAudioRoute(CallAudioState.ROUTE_WIRED_OR_EARPIECE)
    }

    private fun endedCall(id: String, call: Call): EndedCall {
        val details = call.details
        val incoming = details.callDirection == Call.Details.DIRECTION_INCOMING
        val connected = details.connectTimeMillis
        return EndedCall(
            number = numberOf(call),
            name = names[id]?.name.orEmpty(),
            incoming = incoming,
            rejected = incoming && connected <= 0 &&
                (id in rejected || details.disconnectCause?.code == DisconnectCause.REJECTED),
            dialed = id in dialed,
            durationMs = if (connected > 0) (System.currentTimeMillis() - connected).coerceAtLeast(0) else 0,
            busy = !incoming && connected <= 0 && details.disconnectCause?.code == DisconnectCause.BUSY,
            account = details.accountHandle,
        )
    }

    private fun markDialed(id: String, state: Int) {
        if (state == Call.STATE_DIALING || state == Call.STATE_ACTIVE) dialed.add(id)
    }

    /** Süren görüşme bittiyse sıradaki çağrıyı cevaplar. Çalan çağrı kapandıysa beklemekten vazgeçer. */
    private fun answerPending() {
        val id = pendingAnswer ?: return
        val ringing = calls[id]
        if (ringing == null || stateOf(ringing) != Call.STATE_RINGING) {
            pendingAnswer = null
        } else if (calls.none { (other, call) -> other != id && stateOf(call) in FOREGROUND }) {
            pendingAnswer = null
            answer(id)
        }
    }

    internal fun showRedial(plan: RedialPlan?) {
        redial = plan
        listeners.forEach { it.onRedialChanged(plan) }
    }

    /** Deneme başlıyor: ekran, yeni çağrı gelene kadar olduğu gibi kalır. */
    internal fun takeRedial(): RedialPlan? = redial.also { redial = null }

    /** Sistem SIM seçilmesini bekliyorsa ve tek SIM varsa kullanıcıya sorulmaz. */
    private fun selectOnlySim(call: Call, state: Int) {
        if (state != Call.STATE_SELECT_PHONE_ACCOUNT) return
        val sim = service?.let { SimAccounts.list(it) }?.singleOrNull() ?: return
        call.phoneAccountSelected(sim, false)
    }

    // ---- CallControlModule'den gelenler ----

    @Synchronized
    fun activeCalls(): List<CallInfo> = calls.map { (id, call) -> toInfo(id, call) }

    /** Aramanın yapıldığı SIM hesabı. */
    fun accountId(id: String): String? = calls[id]?.details?.accountHandle?.id

    fun answer(id: String) {
        calls[id]?.answer(VideoProfile.STATE_AUDIO_ONLY)
    }

    /** Süren görüşmeyi bitirir, kapandığı anda çalan aramayı cevaplar. Bekletilen aramaya dokunmaz. */
    fun endAndAnswer(id: String) {
        pendingAnswer = id
        calls.filter { (other, call) -> other != id && call.parent == null && stateOf(call) in FOREGROUND }.values.toList()
            .forEach { it.disconnect() }
        answerPending()
    }

    /** message verilirse arayana SMS olarak gönderilir. */
    fun reject(id: String, message: String? = null) {
        val call = calls[id] ?: return
        rejected.add(id)
        call.reject(message != null, message)
    }

    fun hangup(id: String) {
        calls[id]?.disconnect()
    }

    fun hold(id: String, on: Boolean) {
        val call = calls[id] ?: return
        if (on) call.hold() else call.unhold()
    }

    /** Bekleyen aramayla birleştirir. Olmazsa iki arama olduğu gibi kalır. */
    fun merge(id: String) {
        val call = calls[id] ?: return
        val others = call.conferenceableCalls
        val target = others.firstOrNull { stateOf(it) == Call.STATE_HOLDING } ?: others.firstOrNull()
        if (target != null) {
            call.conference(target)
        } else if (call.details.can(Call.Details.CAPABILITY_MERGE_CONFERENCE)) {
            call.mergeConference()
        }
    }

    /** Kişiyi birleştirilmiş görüşmeden ayırır; onunla konuşulur, sistem diğerlerini bekletir. */
    fun split(id: String) {
        calls[id]?.splitFromConference()
    }

    /** Bekleyen dahili numarayı gönderir veya göndermekten vazgeçer. */
    fun continuePostDial(id: String, send: Boolean) {
        val call = calls[id] ?: return
        if (postDials.remove(id) == null) return
        call.postDialContinue(send)
        publish(id, call)
    }

    /** Arayanın numara türü ve resmi; rehberde yoksa veya henüz okunmadıysa null. */
    fun callerInfo(id: String): CallerInfo? = names[id]?.info

    fun selectPhoneAccount(id: String, handle: PhoneAccountHandle) {
        calls[id]?.phoneAccountSelected(handle, false)
    }

    fun playDtmf(id: String, digit: Char) {
        calls[id]?.playDtmfTone(digit)
    }

    fun stopDtmf(id: String) {
        calls[id]?.stopDtmfTone()
    }

    fun setMuted(muted: Boolean) {
        service?.setMuted(muted)
    }

    @Suppress("DEPRECATION")
    fun setAudioRoute(route: String) {
        bluetoothChosen = route == "bluetooth"
        val value = when (route) {
            "speaker" -> CallAudioState.ROUTE_SPEAKER
            "bluetooth" -> CallAudioState.ROUTE_BLUETOOTH
            "wired" -> CallAudioState.ROUTE_WIRED_HEADSET
            else -> CallAudioState.ROUTE_EARPIECE
        }
        service?.setAudioRoute(value)
    }

    fun audioInfo(): AudioInfo {
        val state = lastAudio ?: return AudioInfo(false, "earpiece", emptyList())
        return AudioInfo(
            muted = state.isMuted,
            route = routeName(state.route),
            supportedRoutes = ROUTES.filter { (mask, _) -> state.supportedRouteMask and mask != 0 }.map { it.second },
        )
    }

    // ---- yardımcılar ----

    private fun publish(id: String, call: Call) {
        if (calls[id] !== call) return
        val info = toInfo(id, call)
        listeners.forEach { it.onCallStateChanged(info) }
    }

    /** Birleştirilmiş görüşme eklenince katılımcıların parentId'si belli olur. */
    private fun publishChildren(call: Call) = call.children.forEach { child -> idOf(child)?.let { publish(it, child) } }

    /** Adı arka planda arar; bulunursa çağrı bilgisi güncellenmiş gibi yayınlanır. Hata aramayı etkilemez. */
    private fun resolveName(id: String, call: Call) {
        val number = numberOf(call)
        val context = service?.applicationContext
        if (context == null || number.isEmpty() || names[id]?.number == number) return
        names[id] = NameLookup(number, "")
        lookupExecutor.execute {
            val contact = try {
                ContactLookup.find(context, number)
            } catch (e: Exception) {
                Log.w("CallManager", "Contact lookup failed", e)
                null
            }
            if (contact == null || contact.name.isEmpty()) return@execute
            val label = Phone.getTypeLabel(
                AppLanguage.localized(context).resources,
                contact.phoneType,
                contact.phoneLabel,
            ).toString()
            fun show(photo: Bitmap?) = mainHandler.post {
                if (calls[id] !== call) return@post
                names[id] = NameLookup(number, contact.name, CallerInfo(label, photo))
                publish(id, call)
            }
            // Ad, fotoğrafın okunmasını beklemez.
            show(null)
            CallerIcon.photo(context, contact.photo)?.let(::show)
        }
    }

    private fun isConference(call: Call): Boolean = call.details.hasProperty(Call.Details.PROPERTY_CONFERENCE)

    /** Bazı operatörler birleştirilmiş görüşmeye kendi iç adresini yazıyor; o numara sayılmaz. */
    private fun numberOf(call: Call): String =
        if (isConference(call)) "" else call.details.handle?.schemeSpecificPart.orEmpty().let(PostDial::main)

    /** Sesli mesaj aramasının numarası yoktur; adı yazılır. */
    private fun nameOf(id: String, call: Call): String {
        val context = service
        val voicemail = call.details.handle?.scheme == PhoneAccount.SCHEME_VOICEMAIL
        return if (voicemail && context != null) {
            AppLanguage.localized(context).getString(R.string.voicemail)
        } else {
            names[id]?.name.orEmpty()
        }
    }

    private fun idOf(call: Call): String? = calls.entries.firstOrNull { it.value == call }?.key

    @Suppress("DEPRECATION")
    internal fun stateOf(call: Call): Int =
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) call.details.state else call.state

    private fun toInfo(id: String, call: Call): CallInfo {
        val details = call.details
        val sim = simOf(details.accountHandle)
        return CallInfo(
            id = id,
            number = numberOf(call),
            name = nameOf(id, call),
            state = stateName(stateOf(call)),
            direction = when (details.callDirection) {
                Call.Details.DIRECTION_INCOMING -> "incoming"
                Call.Details.DIRECTION_OUTGOING -> "outgoing"
                else -> "unknown"
            },
            connectTime = details.connectTimeMillis,
            canHold = details.can(Call.Details.CAPABILITY_HOLD),
            canText = details.can(Call.Details.CAPABILITY_RESPOND_VIA_TEXT),
            canMerge = call.conferenceableCalls.isNotEmpty() || details.can(Call.Details.CAPABILITY_MERGE_CONFERENCE),
            conference = isConference(call),
            parentId = call.parent?.let { idOf(it) }.orEmpty(),
            simSlot = sim?.slot ?: 0,
            simLabel = sim?.label.orEmpty(),
            canSplit = details.can(Call.Details.CAPABILITY_SEPARATE_FROM_CONFERENCE),
            canDrop = details.can(Call.Details.CAPABILITY_DISCONNECT_FROM_CONFERENCE),
            postDial = postDials[id].orEmpty(),
        )
    }

    /** Çağrı bilgisi sık üretildiği için SIM'ler çağrılar bitene kadar bir kez okunur. */
    private fun simOf(account: PhoneAccountHandle?): SimInfo? {
        val context = service?.applicationContext
        if (account == null || context == null) return null
        return (sims ?: SimAccounts.infos(context).also { sims = it })[account]
    }

    private fun stateName(state: Int): String = when (state) {
        Call.STATE_NEW -> "new"
        Call.STATE_RINGING -> "ringing"
        Call.STATE_DIALING -> "dialing"
        Call.STATE_CONNECTING -> "connecting"
        Call.STATE_ACTIVE -> "active"
        Call.STATE_HOLDING -> "holding"
        Call.STATE_DISCONNECTING -> "disconnecting"
        Call.STATE_DISCONNECTED -> "disconnected"
        Call.STATE_SELECT_PHONE_ACCOUNT -> "select_account"
        else -> "other"
    }

    private const val MAX_BLUETOOTH_AVOIDED = 3

    /** Hattı kullanan durumlar; bunlardan biri varken çalan arama cevaplanamaz. */
    private val FOREGROUND = setOf(
        Call.STATE_ACTIVE,
        Call.STATE_DIALING,
        Call.STATE_CONNECTING,
        Call.STATE_DISCONNECTING,
    )

    private val ROUTES = listOf(
        CallAudioState.ROUTE_EARPIECE to "earpiece",
        CallAudioState.ROUTE_SPEAKER to "speaker",
        CallAudioState.ROUTE_BLUETOOTH to "bluetooth",
        CallAudioState.ROUTE_WIRED_HEADSET to "wired",
    )

    private fun routeName(route: Int): String =
        ROUTES.firstOrNull { it.first == route }?.second ?: "earpiece"
}