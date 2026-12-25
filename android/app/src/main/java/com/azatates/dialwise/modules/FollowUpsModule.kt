package com.azatates.dialwise.modules

import android.app.TimePickerDialog
import android.text.format.DateFormat
import com.azatates.dialwise.followup.FollowUpNotifications
import com.azatates.dialwise.followup.FollowUps
import com.azatates.dialwise.followup.FollowUpsDb
import com.azatates.dialwise.specs.NativeFollowUpsSpec
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReadableArray
import com.facebook.react.bridge.UiThreadUtil
import java.util.Calendar

/** Arama notları ve geri arama hatırlatmaları. */
class FollowUpsModule(reactContext: ReactApplicationContext) : NativeFollowUpsSpec(reactContext) {

    private val context get() = reactApplicationContext

    override fun save(number: String, note: String, remindAt: Double, promise: Promise) = run(promise) {
        FollowUps.save(context, number, note, remindAt.toLong())
        remindAt <= 0 || FollowUpNotifications.enabled(context)
    }

    override fun listNotes(numbers: ReadableArray, promise: Promise) = run(promise) {
        Arguments.createArray().apply {
            FollowUps.notes(context, numbers.strings()).forEach {
                pushMap(
                    Arguments.createMap().apply {
                        putDouble("id", it.id.toDouble())
                        putString("text", it.text)
                        putDouble("date", it.createdAt.toDouble())
                    },
                )
            }
        }
    }

    override fun listAllNotes(promise: Promise) = run(promise) {
        Arguments.createArray().apply {
            FollowUps.allNotes(context).forEach { (note, number, name) ->
                pushMap(
                    Arguments.createMap().apply {
                        putDouble("id", note.id.toDouble())
                        putString("text", note.text)
                        putDouble("date", note.createdAt.toDouble())
                        putString("number", number)
                        putString("name", name)
                    },
                )
            }
        }
    }

    override fun deleteNote(id: Double, promise: Promise) = run(promise) {
        FollowUpsDb.get(context).deleteNote(id.toLong())
        null
    }

    override fun listReminders(numbers: ReadableArray, promise: Promise) = run(promise) {
        Arguments.createArray().apply {
            FollowUps.callbacks(context, numbers.strings()).forEach {
                pushMap(
                    Arguments.createMap().apply {
                        putDouble("id", it.id.toDouble())
                        putDouble("date", it.dueAt.toDouble())
                    },
                )
            }
        }
    }

    override fun cancelReminder(id: Double, promise: Promise) = run(promise) {
        FollowUps.cancel(context, id.toLong())
        null
    }

    override fun pickTime(promise: Promise) {
        UiThreadUtil.runOnUiThread { showTimePicker(promise) }
    }

    private fun showTimePicker(promise: Promise) {
        val activity = context.currentActivity
        if (activity == null || activity.isFinishing) {
            promise.resolve(0.0)
            return
        }
        val now = Calendar.getInstance()
        var picked = 0L
        val dialog = TimePickerDialog(
            activity,
            { _, hour, minute ->
                val time = Calendar.getInstance().apply {
                    set(Calendar.HOUR_OF_DAY, hour)
                    set(Calendar.MINUTE, minute)
                    set(Calendar.SECOND, 0)
                    set(Calendar.MILLISECOND, 0)
                    // Geçmiş bir saat seçildiyse yarın kastediliyor.
                    if (timeInMillis <= System.currentTimeMillis()) add(Calendar.DAY_OF_YEAR, 1)
                }
                picked = time.timeInMillis
            },
            now.get(Calendar.HOUR_OF_DAY),
            now.get(Calendar.MINUTE),
            DateFormat.is24HourFormat(activity),
        )
        dialog.setOnDismissListener { promise.resolve(picked.toDouble()) }
        dialog.show()
    }

    private fun ReadableArray.strings(): List<String> =
        toArrayList().filterIsInstance<String>().filter { it.isNotEmpty() }

    private fun run(promise: Promise, block: () -> Any?) = FollowUps.executor.execute {
        try {
            promise.resolve(block())
        } catch (e: Exception) {
            promise.reject("E_FOLLOW_UP", e.message, e)
        }
    }

    companion object {
        const val NAME = NativeFollowUpsSpec.NAME
    }
}
