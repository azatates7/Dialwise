package com.azatates.dialwise.telecom

import android.annotation.SuppressLint
import android.content.Context
import android.net.Uri
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.telecom.PhoneAccountHandle
import android.telecom.TelecomManager
import android.util.Log
import com.azatates.dialwise.modules.AppSettingsModule

/** Meşgul çıkan aramanın yeniden denenmesi. */
class RedialPlan(
    val number: String,
    val name: String,
    val account: PhoneAccountHandle?,
    val attempt: Int,
    val attempts: Int,
    val dueAt: Long,
)

/**
 * "Meşgulse yeniden ara" ayarı. Geri sayım yalnızca görüşme ekranı açıkken sürer: ekrandan çıkmak
 * vazgeçmek sayılır, böylece kullanıcının haberi olmadan arama yapılmaz.
 */
object Redial {

    private const val DIAL_TIMEOUT_MS = 10_000L

    private val handler = Handler(Looper.getMainLooper())

    /** Numara ve o numara için yapılan deneme sayısı. */
    private var progress: Pair<String, Int>? = null

    /** Arama meşgul olduğu için bittiyse ve deneme hakkı kaldıysa geri sayımı başlatır. */
    fun scheduleAfter(context: Context, ended: EndedCall): Boolean {
        val app = context.applicationContext
        val settings = AppSettingsModule.json(app)
        val attempts = settings.optInt("redialCount", 3)
        val made = progress?.takeIf { it.first == ended.number }?.second ?: 0
        val again = ended.busy && ended.number.isNotEmpty() && made < attempts &&
            settings.optBoolean("redial", false) && !EmergencyNumbers.contains(app, ended.number)
        if (!again) {
            progress = null
            return false
        }
        progress = ended.number to made + 1
        val delay = settings.optInt("redialInterval", 30).coerceAtLeast(5) * 1_000L
        val plan = RedialPlan(
            number = ended.number,
            name = ended.name,
            account = ended.account,
            attempt = made + 1,
            attempts = attempts,
            dueAt = System.currentTimeMillis() + delay,
        )
        CallManager.showRedial(plan)
        handler.postDelayed({ if (CallManager.redial === plan) dial(app) }, delay)
        return true
    }

    /** Bekleyen denemeyi hemen yapar. */
    @SuppressLint("MissingPermission") // Arama izni yoksa SecurityException yakalanır.
    fun dial(context: Context) {
        val plan = CallManager.takeRedial() ?: return
        val extras = Bundle()
        plan.account?.let { extras.putParcelable(TelecomManager.EXTRA_PHONE_ACCOUNT_HANDLE, it) }
        try {
            context.getSystemService(TelecomManager::class.java)
                ?.placeCall(Uri.fromParts("tel", plan.number, null), extras)
        } catch (e: SecurityException) {
            Log.w("Redial", "Could not place the call", e)
            cancel()
            return
        }
        // Sistem aramayı başlatmadıysa (örneğin uçak modu) ekran açık kalmasın.
        handler.postDelayed({
            if (CallManager.activeCalls().isEmpty() && CallManager.redial == null && CallManager.summary == null) cancel()
        }, DIAL_TIMEOUT_MS)
    }

    fun cancel() {
        progress = null
        CallManager.showRedial(null)
    }
}
