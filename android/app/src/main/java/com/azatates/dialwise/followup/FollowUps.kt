package com.azatates.dialwise.followup

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.os.Build
import android.telephony.PhoneNumberUtils
import android.util.Log
import com.azatates.dialwise.contacts.ContactLookup
import com.azatates.dialwise.modules.AppSettingsModule
import com.azatates.dialwise.telecom.CallManager
import com.azatates.dialwise.telecom.EndedCall
import com.azatates.dialwise.telecom.MissedCalls
import com.azatates.dialwise.telecom.SimCountry
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors

/**
 * Arama sonrası işler: notlar, geri arama hatırlatması ve reddedilip dönülmeyen aramalar.
 * Veritabanı ve rehber okur; dışarıdan her şey [executor] üzerinde çağrılır.
 */
object FollowUps {

    private const val TAG = "FollowUps"
    private const val REJECTED_DELAY_MS = 30 * 60_000L

    /** Android 12+ daha dar pencereyi kabul etmiyor. */
    private const val WINDOW_MS = 10 * 60_000L

    val executor: ExecutorService = Executors.newSingleThreadExecutor()

    private class Person(val numberKey: String, val contactKey: String, val name: String)

    /**
     * Biten her aramada çağrılır. Reddedilen arama için 30 dakikalık hatırlatma kurar; aynı kişiyle
     * yapılan başka her arama (yeniden araması veya onu araman) bekleyen hatırlatmayı kaldırır. Kullanıcının
     * kurduğu hatırlatma ise ancak konuşulunca kalkar.
     */
    fun onCallEnded(context: Context, call: EndedCall) {
        val app = context.applicationContext
        if (call.number.isEmpty() || !(call.rejected || call.incoming || call.dialed)) return
        val endedAt = System.currentTimeMillis()
        executor.execute {
            try {
                val person = personOf(app, call.number)
                clearRejected(app, person)
                if (call.durationMs > 0) clearCallbacks(app, person)
                if (call.durationMs > 0 || call.dialed) MissedCalls.cancel(app, person.numberKey)
                if (call.rejected && rejectedReminderOn(app)) {
                    add(app, call.number, person, Reminder.REJECTED, "", endedAt, endedAt + REJECTED_DELAY_MS)
                }
            } catch (e: Exception) {
                Log.w(TAG, "Could not update the reminder", e)
            }
        }
    }

    /** Not ve hatırlatma. remindAt 0 ise yalnızca not kaydedilir. */
    fun save(context: Context, number: String, note: String, remindAt: Long) {
        val person = personOf(context, number)
        if (note.isNotEmpty()) FollowUpsDb.get(context).addNote(person.numberKey, note)
        if (remindAt > 0) {
            add(context, number, person, Reminder.CALLBACK, note, System.currentTimeMillis(), remindAt)
        }
    }

    fun notes(context: Context, numbers: List<String>): List<Note> =
        if (numbers.isEmpty()) emptyList() else FollowUpsDb.get(context).notes(numbers.map { keyOf(context, it) })

    /** Tüm notlar, yeniden eskiye; kişinin rehberdeki güncel adıyla. */
    fun allNotes(context: Context): List<NoteWithPerson> {
        val names = HashMap<String, String>()
        return FollowUpsDb.get(context).allNotes().map { (note, number) ->
            NoteWithPerson(note, number, names.getOrPut(number) { ContactLookup.find(context, number)?.name.orEmpty() })
        }
    }

    /** Bu numaralar için kullanıcının kurduğu, henüz zamanı gelmemiş hatırlatmalar. */
    fun callbacks(context: Context, numbers: List<String>): List<Reminder> {
        val keys = numbers.map { keyOf(context, it) }.toSet()
        return FollowUpsDb.get(context).reminders().filter { it.kind == Reminder.CALLBACK && it.numberKey in keys }
    }

    fun cancel(context: Context, id: Long) {
        FollowUpsDb.get(context).takeReminder(id)
        cancelAlarms(context, id)
    }

    /** Alarm çaldı. */
    fun fire(context: Context, id: Long) {
        val reminder = FollowUpsDb.get(context).takeReminder(id) ?: return
        cancelAlarms(context, id)
        if (reminder.kind == Reminder.REJECTED) {
            // Şu an o kişiyle görüşülüyorsa arama henüz bitmediği için hatırlatma kalkmamıştır.
            val talking = CallManager.activeCalls().any {
                it.number.isNotEmpty() && matches(reminder, personOf(context, it.number))
            }
            if (talking || !rejectedReminderOn(context)) return
        }
        val name = ContactLookup.find(context, reminder.number)?.name.orEmpty().ifEmpty { reminder.name }
        FollowUpNotifications.show(context, reminder, name)
    }

    /** Yeniden başlatma alarmları siler; bekleyenler yeniden kurulur. Zamanı geçmiş olan hemen çalar. */
    fun rescheduleAll(context: Context) =
        FollowUpsDb.get(context).reminders().forEach { schedule(context, it.id, it.dueAt) }

    private fun rejectedReminderOn(context: Context): Boolean =
        AppSettingsModule.json(context).optBoolean("rejectedReminder", true)

    private fun clearRejected(context: Context, person: Person) {
        FollowUpsDb.get(context).reminders()
            .filter { it.kind == Reminder.REJECTED && matches(it, person) }
            .forEach { cancel(context, it.id) }
        FollowUpNotifications.cancelRejected(context, person.numberKey)
    }

    private fun clearCallbacks(context: Context, person: Person) = FollowUpsDb.get(context).reminders()
        .filter { it.kind == Reminder.CALLBACK && matches(it, person) }
        .forEach { cancel(context, it.id) }

    /** Kişinin başka numarasından yapılan arama da sayılır. */
    private fun matches(r: Reminder, p: Person): Boolean =
        r.numberKey == p.numberKey || (r.contactKey.isNotEmpty() && r.contactKey == p.contactKey)

    private fun add(
        context: Context,
        number: String,
        person: Person,
        kind: String,
        note: String,
        callAt: Long,
        dueAt: Long,
    ) {
        val reminder = Reminder(
            kind = kind,
            number = number,
            numberKey = person.numberKey,
            contactKey = person.contactKey,
            name = person.name,
            note = note,
            callAt = callAt,
            dueAt = dueAt,
        )
        schedule(context, FollowUpsDb.get(context).addReminder(reminder), dueAt)
    }

    private fun personOf(context: Context, number: String): Person {
        val contact = ContactLookup.find(context, number)
        return Person(keyOf(context, number), contact?.lookupKey.orEmpty(), contact?.name.orEmpty())
    }

    internal fun keyOf(context: Context, number: String): String =
        PhoneNumberUtils.formatNumberToE164(number, SimCountry.iso(context))
            ?: PhoneNumberUtils.normalizeNumber(number).ifEmpty { number }

    // ---- Alarm ----

    /**
     * Dakik alarm izni istenmez. İzinsiz iki alarm birlikte kurulur: pencereli olan telefon kullanılırken
     * en geç 10 dakikada, diğeri telefon uykudayken de çalar. İlk çalan hatırlatmayı alır.
     */
    private fun schedule(context: Context, id: Long, dueAt: Long) {
        val alarms = context.getSystemService(AlarmManager::class.java) ?: return
        val (first, second) = alarmIntents(context, id)
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S || alarms.canScheduleExactAlarms()) {
            alarms.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, dueAt, first)
        } else {
            alarms.setWindow(AlarmManager.RTC_WAKEUP, dueAt, WINDOW_MS, first)
            alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, dueAt, second)
        }
    }

    private fun cancelAlarms(context: Context, id: Long) {
        val alarms = context.getSystemService(AlarmManager::class.java) ?: return
        alarmIntents(context, id).toList().forEach(alarms::cancel)
    }

    private fun alarmIntents(context: Context, id: Long): Pair<PendingIntent, PendingIntent> {
        fun intent(code: Int) = PendingIntent.getBroadcast(
            context,
            code,
            FollowUpReceiver.intent(context, id),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
        return intent(0) to intent(1)
    }
}
