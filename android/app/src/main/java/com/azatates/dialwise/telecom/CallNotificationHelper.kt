package com.azatates.dialwise.telecom

import android.Manifest
import android.app.PendingIntent
import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationChannelCompat
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.app.Person
import androidx.core.content.ContextCompat
import androidx.core.graphics.drawable.IconCompat
import com.azatates.dialwise.AppLanguage
import com.azatates.dialwise.R

/**
 * Gelen ve devam eden arama bildirimleri (CallStyle).
 * İkisi de aynı bildirim id'sini kullanır: gelen arama cevaplanınca bildirim yerinde güncellenir.
 *
 * Android 12+ CallStyle bildirimlerinin ya bir foreground service'e bağlı olmasını ya da
 * full-screen intent taşımasını istiyor; burada full-screen intent kullanılıyor.
 */
object CallNotificationHelper {

    private const val CHANNEL_INCOMING = "incoming_calls"
    /** Arama ekranı açıkken kullanılır; bildirim ekrana inmez. */
    private const val CHANNEL_INCOMING_QUIET = "incoming_calls_quiet"
    private const val CHANNEL_ONGOING = "ongoing_calls"
    private const val NOTIFICATION_ID = 1001

    private const val REQUEST_CONTENT = 1
    private const val REQUEST_ANSWER = 2
    private const val REQUEST_DECLINE = 3
    private const val REQUEST_HANG_UP = 4

    fun ensureChannels(context: Context) {
        val manager = NotificationManagerCompat.from(context)
        // Zil sesini sistem çalıyor (IN_CALL_SERVICE_RINGING=false), kanallar sessiz.
        manager.createNotificationChannel(
            NotificationChannelCompat.Builder(CHANNEL_INCOMING, NotificationManagerCompat.IMPORTANCE_HIGH)
                .setName(AppLanguage.localized(context).getString(R.string.channel_incoming_calls))
                .setSound(null, null)
                .setVibrationEnabled(false)
                .build(),
        )
        manager.createNotificationChannel(
            NotificationChannelCompat.Builder(CHANNEL_INCOMING_QUIET, NotificationManagerCompat.IMPORTANCE_LOW)
                .setName(AppLanguage.localized(context).getString(R.string.channel_incoming_quiet))
                .setSound(null, null)
                .setVibrationEnabled(false)
                .build(),
        )
        manager.createNotificationChannel(
            NotificationChannelCompat.Builder(CHANNEL_ONGOING, NotificationManagerCompat.IMPORTANCE_DEFAULT)
                .setName(AppLanguage.localized(context).getString(R.string.channel_ongoing_calls))
                .setSound(null, null)
                .setVibrationEnabled(false)
                .build(),
        )
    }

    private var bannerShown = false

    /** banner: ekrana inen, düğmeli bildirim. Kapalıysa yalnızca bildirim panelinde durur. */
    fun showIncoming(context: Context, call: CallInfo, banner: Boolean) {
        // Ekrana inmiş bildirim güncellenince yukarıda kalabilir; önce kaldırılır.
        if (bannerShown && !banner) cancel(context)
        bannerShown = banner
        val builder = NotificationCompat.Builder(context, if (banner) CHANNEL_INCOMING else CHANNEL_INCOMING_QUIET)
            .setSmallIcon(R.drawable.ic_call)
            .setColor(context.getColor(R.color.call_green))
            .setCategory(NotificationCompat.CATEGORY_CALL)
            // Kilit ekranında düğmeler ve arayan gizlenmesin.
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setPriority(if (banner) NotificationCompat.PRIORITY_MAX else NotificationCompat.PRIORITY_LOW)
            .setOngoing(true)
            .setContentIntent(contentIntent(context))
            // CallStyle bunu zorunlu tutar; sessiz kanalda ekran açmaz.
            .setFullScreenIntent(contentIntent(context), banner)
            .setStyle(
                NotificationCompat.CallStyle.forIncomingCall(
                    caller(context, call),
                    broadcast(context, CallActionReceiver.ACTION_DECLINE, call.id, REQUEST_DECLINE),
                    PendingIntent.getActivity(
                        context,
                        REQUEST_ANSWER,
                        InCallActivity.intent(context, answerCallId = call.id),
                        FLAGS,
                    ),
                ),
            )
        detail(context, call)?.let(builder::setContentText)
        post(context, builder)
    }

    fun showOngoing(context: Context, call: CallInfo, recording: Boolean) {
        val builder = NotificationCompat.Builder(context, CHANNEL_ONGOING)
            .setSmallIcon(R.drawable.ic_call)
            .setColor(context.getColor(R.color.call_green))
            .setCategory(NotificationCompat.CATEGORY_CALL)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setContentIntent(contentIntent(context))
            .setFullScreenIntent(contentIntent(context), false)
            .setStyle(
                NotificationCompat.CallStyle.forOngoingCall(
                    caller(context, call),
                    broadcast(context, CallActionReceiver.ACTION_HANG_UP, call.id, REQUEST_HANG_UP),
                ),
            )
        detail(context, call)?.let(builder::setContentText)
        if (recording) builder.setContentText(AppLanguage.localized(context).getString(R.string.recording_indicator))
        if (call.connectTime > 0) {
            builder.setUsesChronometer(true).setWhen(call.connectTime).setShowWhen(true)
        }
        post(context, builder)
    }

    fun cancel(context: Context) {
        bannerShown = false
        NotificationManagerCompat.from(context).cancel(NOTIFICATION_ID)
    }

    // ---- yardımcılar ----

    private const val FLAGS = PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE

    private fun post(context: Context, builder: NotificationCompat.Builder) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
            ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) !=
            PackageManager.PERMISSION_GRANTED
        ) {
            return
        }
        NotificationManagerCompat.from(context).notify(NOTIFICATION_ID, builder.build())
    }

    private fun caller(context: Context, call: CallInfo): Person {
        val fallback = if (call.conference) R.string.conference_call else R.string.unknown_caller
        val icon = CallManager.callerInfo(call.id)?.photo ?: CallerIcon.letter(context, call.name)
        return Person.Builder()
            .setName(
                call.name
                    .ifEmpty { SimCountry.format(context, call.number) }
                    .ifEmpty { AppLanguage.localized(context).getString(fallback) },
            )
            .setIcon(icon?.let(IconCompat::createWithBitmap))
            .setImportant(true)
            .build()
    }

    /** "Cep · SIM 1 · 0555 000 00 01"; yazılacak bir şey yoksa null (sistemin kendi metni kalır). */
    private fun detail(context: Context, call: CallInfo): String? = listOfNotNull(
        CallManager.callerInfo(call.id)?.label?.ifEmpty { null },
        if (call.simSlot > 0) "SIM ${call.simSlot}" else null,
        // Ad yoksa numara zaten başlıktadır.
        if (call.name.isNotEmpty() && call.number.isNotEmpty()) SimCountry.format(context, call.number) else null,
    ).joinToString(" · ").ifEmpty { null }

    private fun contentIntent(context: Context): PendingIntent =
        PendingIntent.getActivity(context, REQUEST_CONTENT, InCallActivity.intent(context), FLAGS)

    private fun broadcast(context: Context, action: String, callId: String, requestCode: Int): PendingIntent =
        PendingIntent.getBroadcast(
            context,
            requestCode,
            CallActionReceiver.intent(context, action, callId),
            FLAGS,
        )
}