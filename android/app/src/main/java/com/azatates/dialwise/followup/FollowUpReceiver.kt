package com.azatates.dialwise.followup

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.util.Log

/** Hatırlatma alarmı; ayrıca telefon yeniden başlayınca veya uygulama güncellenince alarmları yeniden kurar. */
class FollowUpReceiver : BroadcastReceiver() {

    override fun onReceive(context: Context, intent: Intent) {
        val app = context.applicationContext
        val id = intent.data?.schemeSpecificPart?.toLongOrNull()
        val work: () -> Unit = when (intent.action) {
            ACTION_FIRE -> { { if (id != null) FollowUps.fire(app, id) } }
            Intent.ACTION_BOOT_COMPLETED, Intent.ACTION_MY_PACKAGE_REPLACED -> { { FollowUps.rescheduleAll(app) } }
            else -> return
        }
        val pending = goAsync()
        FollowUps.executor.execute {
            try {
                work()
            } catch (e: Exception) {
                Log.w("FollowUpReceiver", "Reminder failed", e)
            } finally {
                pending.finish()
            }
        }
    }

    companion object {
        private const val ACTION_FIRE = "com.azatates.dialwise.action.REMIND"

        /** Adres her hatırlatmanın alarmını ayrı tutar. */
        fun intent(context: Context, id: Long): Intent =
            Intent(ACTION_FIRE, Uri.fromParts("reminder", id.toString(), null), context, FollowUpReceiver::class.java)
    }
}
