package com.azatates.dialwise.followup

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.util.Log
import com.azatates.dialwise.telecom.MissedCalls

/** Hatırlatma alarmı; ayrıca telefon yeniden başlayınca veya uygulama güncellenince alarmları yeniden kurar. */
class FollowUpReceiver : BroadcastReceiver() {

    override fun onReceive(context: Context, intent: Intent) {
        val app = context.applicationContext
        val id = intent.data?.schemeSpecificPart?.toLongOrNull()
        val work: () -> Unit = when (intent.action) {
            ACTION_FIRE -> { { if (id != null) FollowUps.fire(app, id) } }
            Intent.ACTION_BOOT_COMPLETED, Intent.ACTION_MY_PACKAGE_REPLACED -> {
                {
                    FollowUps.rescheduleAll(app)
                    Birthdays.schedule(app)
                }
            }
            ACTION_REMIND_LATER -> {
                {
                    intent.data?.schemeSpecificPart?.let { number ->
                        FollowUps.save(app, number, "", System.currentTimeMillis() + REMIND_LATER_MS)
                        MissedCalls.showReminderSet(app, number)
                    }
                }
            }
            ACTION_BIRTHDAY -> { { Birthdays.fire(app) } }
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

        private const val ACTION_BIRTHDAY = "com.azatates.dialwise.action.BIRTHDAY"

        private const val ACTION_REMIND_LATER = "com.azatates.dialwise.action.REMIND_LATER"
        private const val REMIND_LATER_MS = 60 * 60_000L

        /** Cevapsız arama bildirimindeki "Hatırlat": bir saat sonrasına kurulur. */
        fun remindIntent(context: Context, number: String): Intent =
            Intent(ACTION_REMIND_LATER, Uri.fromParts("tel", number, null), context, FollowUpReceiver::class.java)

        fun birthdayIntent(context: Context): Intent = Intent(ACTION_BIRTHDAY, null, context, FollowUpReceiver::class.java)

        /** Adres her hatırlatmanın alarmını ayrı tutar. */
        fun intent(context: Context, id: Long): Intent =
            Intent(ACTION_FIRE, Uri.fromParts("reminder", id.toString(), null), context, FollowUpReceiver::class.java)
    }
}
