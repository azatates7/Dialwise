package com.azatates.dialwise.telecom

import android.annotation.SuppressLint
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.provider.CallLog.Calls
import android.telecom.PhoneAccountHandle
import android.telecom.TelecomManager
import android.text.format.DateUtils
import android.util.Log
import androidx.core.app.NotificationChannelCompat
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import com.azatates.dialwise.AppLanguage
import com.azatates.dialwise.MainActivity
import com.azatates.dialwise.R
import com.azatates.dialwise.contacts.ContactLookup
import com.azatates.dialwise.followup.FollowUpNotifications
import com.azatates.dialwise.followup.FollowUpReceiver
import com.azatates.dialwise.followup.FollowUps

/**
 * Sistem cevapsız aramayı varsayılan telefon uygulamasına bildirir; alıcı varsa kendi bildirimini göstermez.
 * Yayın yalnızca sistemden kabul edilir (manifest'teki izin).
 */
class MissedCallReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action != TelecomManager.ACTION_SHOW_MISSED_CALLS_NOTIFICATION) return
        val app = context.applicationContext
        val count = intent.getIntExtra(TelecomManager.EXTRA_NOTIFICATION_COUNT, 0)
        val number = intent.getStringExtra(TelecomManager.EXTRA_NOTIFICATION_PHONE_NUMBER).orEmpty()
        if (count <= 0) {
            MissedCalls.cancelAll(app)
            return
        }
        val pending = goAsync()
        FollowUps.executor.execute {
            try {
                MissedCalls.show(app, number)
            } catch (e: Exception) {
                Log.w("MissedCallReceiver", "Could not show the missed call", e)
            } finally {
                pending.finish()
            }
        }
    }
}

/** Cevapsız arama bildirimleri: her kişi için bir tane. Rehberi ve arama kaydını okuyanlar ana thread'de çağrılmaz. */
object MissedCalls {

    private const val CHANNEL = "missed_calls"
    private const val ID = 1006
    private const val HIDDEN = "hidden"
    private const val CONFIRMATION_MS = 6_000L
    private const val FLAGS = PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE

    private class Row(val number: String, val date: Long, val account: PhoneAccountHandle?)

    /** Bu numaranın görülmemiş aramaları tek bildirimde toplanır. number boşsa gizli numaradır. */
    @SuppressLint("MissingPermission")
    fun show(context: Context, number: String) {
        if (!enabled(context)) return
        val key = tag(context, number)
        // Arama kaydı okunamasa da (izin yok, satır henüz yazılmadı) cevapsız arama gösterilir.
        val rows = unseen(context).filter { tag(context, it.number) == key }
        val latest = rows.firstOrNull() ?: Row(number, System.currentTimeMillis(), null)
        val contact = ContactLookup.find(context, number)
        val texts = AppLanguage.localized(context)
        val slot = latest.account?.let { SimAccounts.slots(context)[it] } ?: 0
        val count = rows.size.coerceAtLeast(1)
        val dateFlags = DateUtils.FORMAT_SHOW_TIME or
            if (DateUtils.isToday(latest.date)) 0 else DateUtils.FORMAT_SHOW_DATE
        val text = listOfNotNull(
            texts.resources.getQuantityString(R.plurals.missed_calls, count, count),
            DateUtils.formatDateTime(texts, latest.date, dateFlags),
            if (slot > 0) "SIM $slot" else null,
        ).joinToString(" · ")
        val name = contact?.name.orEmpty()
        val builder = base(context)
            .setContentTitle(titleOf(texts, name, number))
            .setContentText(text)
            .setWhen(latest.date)
            .setShowWhen(true)
            .setLargeIcon(CallerIcon.photo(context, contact?.photo.orEmpty()) ?: CallerIcon.letter(context, name))
            .setContentIntent(openRecents(context))
        if (number.isNotEmpty()) {
            builder
                .addAction(R.drawable.ic_call, texts.getString(R.string.follow_up_call), FollowUpNotifications.call(context, number))
                .addAction(R.drawable.ic_message, texts.getString(R.string.follow_up_message), FollowUpNotifications.message(context, number))
                .addAction(
                    R.drawable.ic_alarm,
                    texts.getString(R.string.missed_remind),
                    PendingIntent.getBroadcast(context, 0, FollowUpReceiver.remindIntent(context, number), FLAGS),
                )
        }
        NotificationManagerCompat.from(context).notify(key, ID, builder.build())
    }

    /** "Hatırlat"a basıldı: bildirim kısa bir onaya döner ve kendiliğinden kalkar. */
    @SuppressLint("MissingPermission")
    fun showReminderSet(context: Context, number: String) {
        if (!enabled(context)) return
        val texts = AppLanguage.localized(context)
        val name = ContactLookup.find(context, number)?.name.orEmpty()
        val notification = base(context)
            .setContentTitle(titleOf(texts, name, number))
            .setContentText(texts.getString(R.string.missed_reminder_set))
            .setSilent(true)
            .setTimeoutAfter(CONFIRMATION_MS)
            .setContentIntent(openRecents(context))
            .build()
        NotificationManagerCompat.from(context).notify(tag(context, number), ID, notification)
    }

    /** Kişi geri arandı veya onunla konuşuldu. */
    fun cancel(context: Context, numberKey: String) = NotificationManagerCompat.from(context).cancel(numberKey, ID)

    /** Son aramalar açıldı. */
    fun cancelAll(context: Context) {
        val manager = context.getSystemService(NotificationManager::class.java) ?: return
        manager.activeNotifications.filter { it.id == ID }.forEach { manager.cancel(it.tag, ID) }
    }

    private fun base(context: Context) = NotificationCompat.Builder(context, CHANNEL)
        .setSmallIcon(R.drawable.ic_call_missed)
        .setColor(context.getColor(R.color.missed_call))
        .setCategory(NotificationCompat.CATEGORY_MISSED_CALL)
        .setAutoCancel(true)

    private fun titleOf(texts: Context, name: String, number: String): String = when {
        name.isNotEmpty() -> name
        number.isEmpty() -> texts.getString(R.string.hidden_number)
        else -> SimCountry.format(texts, number)
    }

    private fun tag(context: Context, number: String) = if (number.isEmpty()) HIDDEN else FollowUps.keyOf(context, number)

    private fun unseen(context: Context): List<Row> = try {
        context.contentResolver.query(
            Calls.CONTENT_URI,
            arrayOf(
                Calls.NUMBER,
                Calls.NUMBER_PRESENTATION,
                Calls.DATE,
                Calls.PHONE_ACCOUNT_COMPONENT_NAME,
                Calls.PHONE_ACCOUNT_ID,
            ),
            "${Calls.TYPE} = ${Calls.MISSED_TYPE} AND ${Calls.NEW} = 1",
            null,
            "${Calls.DATE} DESC",
        )?.use { c ->
            buildList {
                while (c.moveToNext()) {
                    val shown = c.getInt(1) == Calls.PRESENTATION_ALLOWED
                    val component = c.getString(3)?.let(ComponentName::unflattenFromString)
                    val account = c.getString(4)?.let { id -> component?.let { PhoneAccountHandle(it, id) } }
                    add(Row(if (shown) c.getString(0).orEmpty() else "", c.getLong(2), account))
                }
            }
        }.orEmpty()
    } catch (_: SecurityException) {
        emptyList()
    }

    private fun openRecents(context: Context): PendingIntent = PendingIntent.getActivity(
        context,
        0,
        Intent(Intent.ACTION_VIEW, Uri.parse("dialwise://recents"), context, MainActivity::class.java)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
        FLAGS,
    )

    private fun enabled(context: Context): Boolean {
        val manager = NotificationManagerCompat.from(context)
        manager.createNotificationChannel(
            NotificationChannelCompat.Builder(CHANNEL, NotificationManagerCompat.IMPORTANCE_DEFAULT)
                .setName(AppLanguage.localized(context).getString(R.string.channel_missed_calls))
                .build(),
        )
        return manager.areNotificationsEnabled()
    }
}
