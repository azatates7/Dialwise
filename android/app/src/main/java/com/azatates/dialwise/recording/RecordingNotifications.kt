package com.azatates.dialwise.recording

import android.Manifest
import android.app.Notification
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.provider.Settings
import androidx.annotation.StringRes
import androidx.core.app.NotificationChannelCompat
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import com.azatates.dialwise.AppLanguage
import com.azatates.dialwise.R
import com.azatates.dialwise.telecom.InCallActivity

/** Kayıt sürerken gösterilen bildirim ve kaydın neden olmadığını anlatan uyarılar. */
object RecordingNotifications {

    const val ONGOING_ID = 1002
    private const val ALERT_ID = 1003
    private const val CHANNEL_ONGOING = "recording"
    private const val CHANNEL_ALERTS = "recording_alerts"

    /** Ön plan servisinin bildirimi zorunludur; gizlemek isteyen kullanıcı bunu sistem ayarından yapar. */
    fun settingsIntent(context: Context): Intent {
        ongoingChannel(context)
        return Intent(Settings.ACTION_CHANNEL_NOTIFICATION_SETTINGS)
            .putExtra(Settings.EXTRA_APP_PACKAGE, context.packageName)
            .putExtra(Settings.EXTRA_CHANNEL_ID, CHANNEL_ONGOING)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    }

    private fun ongoingChannel(context: Context) =
        channel(context, CHANNEL_ONGOING, R.string.channel_recording, NotificationManagerCompat.IMPORTANCE_LOW)

    fun ongoing(context: Context): Notification {
        ongoingChannel(context)
        return NotificationCompat.Builder(context, CHANNEL_ONGOING)
            .setSmallIcon(R.drawable.ic_mic)
            .setContentTitle(AppLanguage.localized(context).getString(R.string.recording_call))
            .setOngoing(true)
            .setContentIntent(
                PendingIntent.getActivity(context, 0, InCallActivity.intent(context), PendingIntent.FLAG_IMMUTABLE),
            )
            .build()
    }

    fun showFailed(context: Context) =
        alert(context, R.string.recording_failed_title, R.string.recording_failed_text, null)

    fun showSilenced(context: Context, silence: String) = alert(
        context,
        R.string.recording_silenced_title,
        if (silence == Silence.BLOCKED) R.string.recording_silenced_text else R.string.recording_empty_text,
        null,
    )

    fun showPermissionNeeded(context: Context) = alert(
        context,
        R.string.recording_permission_title,
        R.string.recording_permission_text,
        Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", context.packageName, null))
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
    )

    private fun alert(context: Context, @StringRes title: Int, @StringRes text: Int, open: Intent?) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
            ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) !=
            PackageManager.PERMISSION_GRANTED
        ) {
            return
        }
        channel(context, CHANNEL_ALERTS, R.string.channel_recording_alerts, NotificationManagerCompat.IMPORTANCE_DEFAULT)
        val message = AppLanguage.localized(context).getString(text)
        val builder = NotificationCompat.Builder(context, CHANNEL_ALERTS)
            .setSmallIcon(R.drawable.ic_mic)
            .setContentTitle(AppLanguage.localized(context).getString(title))
            .setContentText(message)
            .setStyle(NotificationCompat.BigTextStyle().bigText(message))
            // Görüşme sırasında çıkabildiği için ses çıkarmaz.
            .setSilent(true)
            .setAutoCancel(true)
        open?.let { builder.setContentIntent(PendingIntent.getActivity(context, 1, it, PendingIntent.FLAG_IMMUTABLE)) }
        NotificationManagerCompat.from(context).notify(ALERT_ID, builder.build())
    }

    private fun channel(context: Context, id: String, @StringRes name: Int, importance: Int) {
        NotificationManagerCompat.from(context).createNotificationChannel(
            NotificationChannelCompat.Builder(id, importance).setName(AppLanguage.localized(context).getString(name)).build(),
        )
    }
}
