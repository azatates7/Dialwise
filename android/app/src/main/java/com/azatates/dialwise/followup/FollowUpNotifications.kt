package com.azatates.dialwise.followup

import android.Manifest
import android.annotation.SuppressLint
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.telecom.TelecomManager
import androidx.core.app.NotificationChannelCompat
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import com.azatates.dialwise.AppLanguage
import com.azatates.dialwise.MainActivity
import com.azatates.dialwise.R
import com.azatates.dialwise.telecom.SimAccounts
import com.azatates.dialwise.telecom.SimCountry

/** Geri arama bildirimleri: dokununca numara tuş takımında açılır; Ara ve Mesaj doğrudan çalışır. */
object FollowUpNotifications {

    private const val CHANNEL = "follow_ups"
    private const val ID = 1004
    private const val FLAGS = PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE

    fun enabled(context: Context): Boolean {
        ensureChannel(context)
        val manager = NotificationManagerCompat.from(context)
        return manager.areNotificationsEnabled() &&
            manager.getNotificationChannelCompat(CHANNEL)?.importance != NotificationManagerCompat.IMPORTANCE_NONE
    }

    // Bildirim izni enabled() içinde denetleniyor.
    @SuppressLint("MissingPermission")
    fun show(context: Context, reminder: Reminder, name: String) {
        if (!enabled(context)) return
        val texts = AppLanguage.localized(context)
        val number = reminder.number
        val who = name.ifEmpty { SimCountry.format(context, number) }
        val rejected = reminder.kind == Reminder.REJECTED
        val title = if (rejected) who else texts.getString(R.string.follow_up_callback_title, who)
        val text = when {
            rejected -> rejectedText(texts, reminder.callAt)
            else -> reminder.note.ifEmpty { texts.getString(R.string.follow_up_callback_text) }
        }
        val open = Intent(Intent.ACTION_VIEW, Uri.fromParts("tel", number, null), context, MainActivity::class.java)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        val notification = NotificationCompat.Builder(context, CHANNEL)
            .setSmallIcon(R.drawable.ic_call)
            .setCategory(NotificationCompat.CATEGORY_REMINDER)
            .setContentTitle(title)
            .setContentText(text)
            .setStyle(NotificationCompat.BigTextStyle().bigText(text))
            .setAutoCancel(true)
            .setContentIntent(activity(context, open))
            .addAction(R.drawable.ic_call, texts.getString(R.string.follow_up_call), call(context, number))
            .addAction(R.drawable.ic_message, texts.getString(R.string.follow_up_message), message(context, number))
            .build()
        val tag = if (rejected) rejectedTag(reminder.numberKey) else "callback:${reminder.id}"
        NotificationManagerCompat.from(context).notify(tag, ID, notification)
    }

    /** Kişiyle yeniden görüşülünce gösterilmiş uyarı da kalkar. */
    fun cancelRejected(context: Context, numberKey: String) =
        NotificationManagerCompat.from(context).cancel(rejectedTag(numberKey), ID)

    private fun rejectedTag(numberKey: String) = "rejected:$numberKey"

    /** Alarm biraz geç çalabildiği için gerçek süre yazılır; telefon uzun süre kapalı kaldıysa saat olarak. */
    private fun rejectedText(texts: Context, callAt: Long): String {
        val minutes = ((System.currentTimeMillis() - callAt) / 60_000).toInt().coerceAtLeast(30)
        return if (minutes < 120) {
            texts.getString(R.string.follow_up_rejected_minutes, minutes)
        } else {
            texts.getString(R.string.follow_up_rejected_hours, minutes / 60)
        }
    }

    /** Bildirim düğmeleri; cevapsız arama bildirimi de kullanır. */
    fun call(context: Context, number: String): PendingIntent =
        activity(context, callIntent(context, Uri.fromParts("tel", number, null)))

    fun message(context: Context, number: String): PendingIntent = activity(
        context,
        Intent(Intent.ACTION_SENDTO, Uri.fromParts("smsto", number, null)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
    )

    private fun callIntent(context: Context, tel: Uri): Intent {
        val allowed = ContextCompat.checkSelfPermission(context, Manifest.permission.CALL_PHONE) ==
            PackageManager.PERMISSION_GRANTED
        if (!allowed) return Intent(Intent.ACTION_DIAL, tel).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        return Intent(Intent.ACTION_CALL, tel).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK).apply {
            SimAccounts.preferred(context)?.let { putExtra(TelecomManager.EXTRA_PHONE_ACCOUNT_HANDLE, it) }
        }
    }

    private fun activity(context: Context, intent: Intent): PendingIntent =
        PendingIntent.getActivity(context, 0, intent, FLAGS)

    private fun ensureChannel(context: Context) = NotificationManagerCompat.from(context).createNotificationChannel(
        NotificationChannelCompat.Builder(CHANNEL, NotificationManagerCompat.IMPORTANCE_DEFAULT)
            .setName(AppLanguage.localized(context).getString(R.string.channel_follow_ups))
            .build(),
    )
}
