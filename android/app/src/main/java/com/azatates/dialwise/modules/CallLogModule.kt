package com.azatates.dialwise.modules

import android.Manifest
import android.annotation.SuppressLint
import android.content.ComponentName
import android.content.ContentValues
import android.content.pm.PackageManager
import android.database.ContentObserver
import android.database.Cursor
import android.net.Uri
import android.os.Handler
import android.os.Looper
import android.provider.CallLog.Calls
import android.telecom.PhoneAccountHandle
import android.telecom.TelecomManager
import android.util.Log
import androidx.core.content.ContextCompat
import com.azatates.dialwise.contacts.ContactLookup
import com.azatates.dialwise.recording.RecordedCalls
import com.azatates.dialwise.recording.RecordingsDb
import com.azatates.dialwise.specs.NativeCallLogSpec
import com.azatates.dialwise.telecom.MissedCalls
import com.azatates.dialwise.telecom.SimAccounts
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReadableArray
import com.facebook.react.bridge.ReadableMap
import com.facebook.react.bridge.WritableMap
import java.util.concurrent.Executors

/** Sistem arama geçmişini sayfa sayfa okur ve değişiklikleri JS'e bildirir. */
class CallLogModule(reactContext: ReactApplicationContext) : NativeCallLogSpec(reactContext) {

    private val executor = Executors.newSingleThreadExecutor()
    private val resolver get() = reactApplicationContext.contentResolver
    private var observing = false

    private val observer = object : ContentObserver(Handler(Looper.getMainLooper())) {
        override fun onChange(selfChange: Boolean) = emitOnCallLogChanged()
    }

    override fun invalidate() {
        synchronized(this) {
            if (observing) resolver.unregisterContentObserver(observer)
            observing = false
        }
        executor.shutdown()
        super.invalidate()
    }

    override fun query(options: ReadableMap, promise: Promise) {
        // Play politikası: arama geçmişine yalnızca varsayılan telefon uygulamasıyken erişilebilir.
        val telecom = reactApplicationContext.getSystemService(TelecomManager::class.java)
        if (telecom?.defaultDialerPackage != reactApplicationContext.packageName) {
            promise.reject("E_NOT_DEFAULT", "The app is not the default phone app")
            return
        }
        if (!hasPermission(Manifest.permission.READ_CALL_LOG)) {
            promise.reject("E_PERMISSION", "READ_CALL_LOG permission is not granted")
            return
        }
        val types = FILTERS[if (options.hasKey("type")) options.getString("type") else null]
        val numbers = if (options.hasKey("numbers")) {
            options.getArray("numbers")?.toArrayList()?.filterIsInstance<String>()?.filter { it.isNotEmpty() }
        } else {
            null
        }
        val limit = options.getInt("limit").coerceIn(1, MAX_LIMIT)
        val offset = options.getInt("offset").coerceAtLeast(0)
        executor.execute {
            try {
                observe()
                val result = Arguments.createArray()
                read(types, numbers, limit, offset).forEach { result.pushMap(it) }
                promise.resolve(result)
            } catch (e: Exception) {
                promise.reject("E_CALL_LOG", e.message, e)
            }
        }
    }

    // İzin manifest'te yok: bu çağrı varsayılan telefon uygulamasına izinsiz açık.
    @SuppressLint("MissingPermission")
    override fun markMissedAsRead() {
        MissedCalls.cancelAll(reactApplicationContext)
        val telecom = reactApplicationContext.getSystemService(TelecomManager::class.java) ?: return
        if (telecom.defaultDialerPackage != reactApplicationContext.packageName) return
        try {
            telecom.cancelMissedCallsNotification()
        } catch (e: SecurityException) {
            Log.w(NAME, "Could not clear missed calls", e)
        }
        // Bazı telefonlarda sistem yalnızca bildirimi kaldırır; alt menüdeki sayı kalmasın.
        if (!hasPermission(Manifest.permission.WRITE_CALL_LOG)) return
        executor.execute {
            try {
                // Boş güncelleme de değişiklik bildirimi yollayabileceği için önce sayılır.
                if (newMissed() == 0) return@execute
                val seen = ContentValues().apply {
                    put(Calls.NEW, 0)
                    put(Calls.IS_READ, 1)
                }
                resolver.update(Calls.CONTENT_URI, seen, NEW_MISSED, null)
            } catch (e: Exception) {
                Log.w(NAME, "Could not mark missed calls as read", e)
            }
        }
    }

    override fun countNewMissed(promise: Promise) {
        val telecom = reactApplicationContext.getSystemService(TelecomManager::class.java)
        if (telecom?.defaultDialerPackage != reactApplicationContext.packageName ||
            !hasPermission(Manifest.permission.READ_CALL_LOG)
        ) {
            promise.resolve(0.0)
            return
        }
        executor.execute {
            try {
                observe()
                promise.resolve(newMissed().toDouble())
            } catch (e: Exception) {
                promise.reject("E_CALL_LOG", e.message, e)
            }
        }
    }

    private fun newMissed(): Int =
        resolver.query(Calls.CONTENT_URI, arrayOf(Calls._ID), NEW_MISSED, null, null)?.use { it.count } ?: 0

    override fun remove(ids: ReadableArray, promise: Promise) {
        val rows = ids.toArrayList().filterIsInstance<Double>().map { it.toLong() }
        if (!hasPermission(Manifest.permission.WRITE_CALL_LOG)) {
            promise.reject("E_PERMISSION", "WRITE_CALL_LOG permission is not granted")
            return
        }
        executor.execute {
            try {
                rows.chunked(MAX_LIMIT).forEach {
                    resolver.delete(Calls.CONTENT_URI, "${Calls._ID} IN (${it.joinToString()})", null)
                }
                promise.resolve(null)
            } catch (e: Exception) {
                promise.reject("E_CALL_LOG", e.message, e)
            }
        }
    }

    /** Gözlemci izin verilmeden kaydedilemediği için ilk sorguda kaydedilir. */
    @Synchronized
    private fun observe() {
        if (observing) return
        resolver.registerContentObserver(Calls.CONTENT_URI, true, observer)
        observing = true
    }

    private fun read(types: List<Int>?, numbers: List<String>?, limit: Int, offset: Int): List<WritableMap> {
        if (numbers == null) return readFrom(Calls.CONTENT_URI, types, limit, offset)
        // Numarayı farklı yazımlarıyla (+90…, 0…) sistem eşleştirir ama sorgu başına tek numara alır.
        // Bir kişinin numaraları ayrı ayrı okunup tarihe göre birleştirilir.
        return numbers
            .flatMap {
                val uri = Uri.withAppendedPath(Calls.CONTENT_FILTER_URI, Uri.encode(it))
                readFrom(uri, types, offset + limit, 0)
            }
            .distinctBy { it.getDouble("id") }
            .sortedByDescending { it.getDouble("date") }
            .drop(offset)
            .take(limit)
    }

    private fun readFrom(base: Uri, types: List<Int>?, limit: Int, offset: Int): List<WritableMap> {
        val uri = base.buildUpon()
            .appendQueryParameter(Calls.LIMIT_PARAM_KEY, limit.toString())
            .appendQueryParameter(Calls.OFFSET_PARAM_KEY, offset.toString())
            .build()
        val selection = types?.let { "${Calls.TYPE} IN (${it.joinToString()})" }

        val slots = SimAccounts.slots(reactApplicationContext)
        val names = HashMap<String, String?>()
        val recorded = RecordingsDb.get(reactApplicationContext).recordedCalls()
        val rows = ArrayList<WritableMap>()
        resolver.query(uri, PROJECTION, selection, null, "${Calls.DATE} DESC, ${Calls._ID} DESC")?.use { c ->
            while (c.moveToNext()) rows.add(toMap(c, slots, names, recorded))
        }
        return rows
    }

    private fun toMap(
        c: Cursor,
        slots: Map<PhoneAccountHandle, Int>,
        names: HashMap<String, String?>,
        recorded: RecordedCalls,
    ): WritableMap {
        val visible = c.getInt(2) == Calls.PRESENTATION_ALLOWED
        val number = if (visible) c.getString(1).orEmpty() else ""
        // Geçmişteki ad eski kalabildiği için önce rehbere bakılır.
        val name = if (number.isEmpty()) null else names.getOrPut(number) { ContactLookup.find(reactApplicationContext, number)?.name } ?: c.getString(3)
        val component = c.getString(7)?.let(ComponentName::unflattenFromString)
        val account = c.getString(8)
        val slot = if (component != null && account != null) slots[PhoneAccountHandle(component, account)] else null
        return Arguments.createMap().apply {
            putDouble("id", c.getLong(0).toDouble())
            putString("number", number)
            putString("name", name.orEmpty())
            putString("type", typeName(c.getInt(4)))
            putDouble("date", c.getLong(5).toDouble())
            putDouble("duration", c.getLong(6).toDouble())
            putInt("simSlot", slot ?: 0)
            putDouble("recordingId", recorded.find(c.getLong(0), number, c.getLong(5)).toDouble())
        }
    }

    private fun typeName(type: Int): String = when (type) {
        Calls.INCOMING_TYPE, Calls.ANSWERED_EXTERNALLY_TYPE -> "incoming"
        Calls.OUTGOING_TYPE -> "outgoing"
        Calls.MISSED_TYPE -> "missed"
        Calls.REJECTED_TYPE -> "rejected"
        Calls.BLOCKED_TYPE -> "blocked"
        else -> "other"
    }

    private fun hasPermission(permission: String): Boolean =
        ContextCompat.checkSelfPermission(reactApplicationContext, permission) == PackageManager.PERMISSION_GRANTED

    companion object {
        const val NAME = NativeCallLogSpec.NAME
        private const val MAX_LIMIT = 500
        private const val NEW_MISSED = "${Calls.TYPE} = ${Calls.MISSED_TYPE} AND ${Calls.NEW} = 1"

        private val FILTERS = mapOf(
            "missed" to listOf(Calls.MISSED_TYPE),
            "incoming" to listOf(Calls.INCOMING_TYPE, Calls.ANSWERED_EXTERNALLY_TYPE, Calls.REJECTED_TYPE),
            "outgoing" to listOf(Calls.OUTGOING_TYPE),
        )

        // toMap() sütunları bu sırayla okur.
        private val PROJECTION = arrayOf(
            Calls._ID,
            Calls.NUMBER,
            Calls.NUMBER_PRESENTATION,
            Calls.CACHED_NAME,
            Calls.TYPE,
            Calls.DATE,
            Calls.DURATION,
            Calls.PHONE_ACCOUNT_COMPONENT_NAME,
            Calls.PHONE_ACCOUNT_ID,
        )
    }
}
