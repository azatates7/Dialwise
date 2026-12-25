package com.azatates.dialwise.followup

import android.Manifest
import android.annotation.SuppressLint
import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.pm.PackageManager
import android.provider.ContactsContract.CommonDataKinds.Event
import android.provider.ContactsContract.Data
import androidx.core.app.NotificationChannelCompat
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import com.azatates.dialwise.AppLanguage
import com.azatates.dialwise.R
import com.azatates.dialwise.contacts.ContactLinks
import com.azatates.dialwise.contacts.VCardParser
import com.azatates.dialwise.modules.AppSettingsModule
import java.time.LocalDate
import java.time.LocalTime
import java.time.Year
import java.time.ZoneId
import java.time.ZonedDateTime

/** Doğum günü olan kişiler için sabah bildirimi. Varsayılan kapalı (src/store/settings.ts, birthdayReminder). */
object Birthdays {

    private const val CHANNEL = "birthdays"
    private const val ID = 1005
    private const val KEY_LAST = "birthdays_last_day"
    private val TIME: LocalTime = LocalTime.of(9, 0)

    private fun enabled(context: Context) = AppSettingsModule.json(context).optBoolean("birthdayReminder", false)

    /** Bir sonraki sabah 09.00'a alarm kurar; ayar kapalıysa kaldırır. */
    fun schedule(context: Context) {
        val alarms = context.getSystemService(AlarmManager::class.java) ?: return
        val intent = PendingIntent.getBroadcast(
            context,
            0,
            FollowUpReceiver.birthdayIntent(context),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
        if (!enabled(context)) {
            alarms.cancel(intent)
            return
        }
        val now = ZonedDateTime.now()
        val today = now.toLocalDate().atTime(TIME).atZone(ZoneId.systemDefault())
        val next = if (now.isBefore(today)) today else today.plusDays(1)
        alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next.toInstant().toEpochMilli(), intent)
    }

    fun fire(context: Context) {
        schedule(context)
        val today = LocalDate.now()
        val prefs = AppSettingsModule.prefs(context)
        if (!enabled(context) || prefs.getString(KEY_LAST, null) == today.toString()) return
        prefs.edit().putString(KEY_LAST, today.toString()).apply()
        today(context, today).forEach { (id, name) -> show(context, id, name) }
    }

    /** 29 Şubat, artık yıl değilse 28 Şubat'ta hatırlatılır. */
    fun isToday(birthday: String, today: LocalDate): Boolean {
        val date = VCardParser.birthday(birthday).takeLast(5)
        val leapDay = date == "02-29" && !Year.isLeap(today.year.toLong())
        return date.length == 5 && (if (leapDay) "02-28" else date) == today.toString().takeLast(5)
    }

    private fun today(context: Context, today: LocalDate): Map<Long, String> {
        if (ContextCompat.checkSelfPermission(context, Manifest.permission.READ_CONTACTS) !=
            PackageManager.PERMISSION_GRANTED
        ) {
            return emptyMap()
        }
        val people = LinkedHashMap<Long, String>()
        context.contentResolver.query(
            Data.CONTENT_URI,
            arrayOf(Data.CONTACT_ID, Data.DISPLAY_NAME_PRIMARY, Event.START_DATE),
            "${Data.MIMETYPE} = ? AND ${Event.TYPE} = ${Event.TYPE_BIRTHDAY}",
            arrayOf(Event.CONTENT_ITEM_TYPE),
            null,
        )?.use { c ->
            while (c.moveToNext()) {
                if (isToday(c.getString(2).orEmpty(), today)) people[c.getLong(0)] = c.getString(1).orEmpty()
            }
        }
        return people
    }

    @SuppressLint("MissingPermission")
    private fun show(context: Context, id: Long, name: String) {
        val texts = AppLanguage.localized(context)
        val manager = NotificationManagerCompat.from(context)
        manager.createNotificationChannel(
            NotificationChannelCompat.Builder(CHANNEL, NotificationManagerCompat.IMPORTANCE_DEFAULT)
                .setName(texts.getString(R.string.channel_birthdays)).build(),
        )
        if (!manager.areNotificationsEnabled() || name.isEmpty()) return
        val open = PendingIntent.getActivity(
            context,
            0,
            ContactLinks.intent(context, ContactLinks.contact(id)),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
        val notification = NotificationCompat.Builder(context, CHANNEL)
            .setSmallIcon(R.drawable.ic_bell)
            .setCategory(NotificationCompat.CATEGORY_REMINDER)
            .setContentTitle(texts.getString(R.string.birthday_title, name))
            .setContentText(texts.getString(R.string.birthday_text))
            .setContentIntent(open)
            .setAutoCancel(true)
            .build()
        manager.notify("birthday:$id", ID, notification)
    }
}
