package com.azatates.dialwise.recording

import android.content.ContentValues
import android.content.Context
import android.database.sqlite.SQLiteDatabase
import android.database.sqlite.SQLiteOpenHelper
import java.io.File

data class NewRecording(
    val filePath: String,
    val numberRaw: String,
    val numberE164: String?,
    val contactLookup: String?,
    /** "in" veya "out" */
    val direction: String,
    val startedAt: Long,
    val endedAt: Long,
    val durationMs: Long,
    val sizeBytes: Long,
    val phoneAccount: String?,
    val silence: String,
)

/** Kayıtta neden ses olmadığı. */
object Silence {
    const val NONE = ""

    /** Android, görüşme boyunca mikrofonu uygulamaya kapattı. */
    const val BLOCKED = "blocked"

    /** Mikrofon kapatılmadı ama hiç ses gelmedi. */
    const val EMPTY = "empty"
}

/** Bir aramanın kaydını bulmak için. */
class RecordedCalls(private val byCallLogId: Map<Long, Long>, private val unmatched: List<StoredRecording>) {

    /** Kaydın id'si, yoksa 0. Kayıt henüz geçmişle eşleşmediyse numara ve zaman penceresine bakılır. */
    fun find(callLogId: Long, number: String, date: Long): Long =
        byCallLogId[callLogId]
            ?: unmatched.firstOrNull { CallLogMatcher.matches(it.number, it.startedAt, number, date) }?.id
            ?: 0L
}

data class StoredRecording(
    val id: Long,
    val filePath: String,
    val number: String,
    val direction: String,
    val startedAt: Long,
    val durationMs: Long,
    val sizeBytes: Long,
    val callLogId: Long?,
    val silence: String,
)

/** Kayıt bilgileri ve otomatik kayıt için seçilen kişiler (AGENTS.md Bölüm 7). */
class RecordingsDb private constructor(context: Context) :
    SQLiteOpenHelper(context, "recordings.db", null, VERSION) {

    override fun onCreate(db: SQLiteDatabase) {
        db.execSQL(
            """
            CREATE TABLE recordings (
              id              INTEGER PRIMARY KEY AUTOINCREMENT,
              file_path       TEXT NOT NULL UNIQUE,
              number_raw      TEXT,
              number_e164     TEXT,
              contact_lookup  TEXT,
              direction       TEXT NOT NULL,
              started_at      INTEGER NOT NULL,
              ended_at        INTEGER,
              duration_ms     INTEGER,
              size_bytes      INTEGER,
              call_log_id     INTEGER,
              phone_account   TEXT,
              created_at      INTEGER NOT NULL,
              silence         TEXT NOT NULL DEFAULT ''
            )
            """.trimIndent(),
        )
        db.execSQL("CREATE INDEX idx_rec_number ON recordings(number_e164)")
        db.execSQL("CREATE INDEX idx_rec_started ON recordings(started_at)")
        db.execSQL("CREATE TABLE auto_record_rules (contact_lookup TEXT PRIMARY KEY)")
    }

    override fun onUpgrade(db: SQLiteDatabase, oldVersion: Int, newVersion: Int) {
        if (oldVersion < 2) db.execSQL("ALTER TABLE recordings ADD COLUMN silence TEXT NOT NULL DEFAULT ''")
    }

    fun insert(recording: NewRecording): Long = writableDatabase.insertOrThrow(
        "recordings",
        null,
        ContentValues().apply {
            put("file_path", recording.filePath)
            put("number_raw", recording.numberRaw)
            put("number_e164", recording.numberE164)
            put("contact_lookup", recording.contactLookup)
            put("direction", recording.direction)
            put("started_at", recording.startedAt)
            put("ended_at", recording.endedAt)
            put("duration_ms", recording.durationMs)
            put("size_bytes", recording.sizeBytes)
            put("phone_account", recording.phoneAccount)
            put("silence", recording.silence)
            put("created_at", System.currentTimeMillis())
        },
    )

    fun setCallLogId(id: Long, callLogId: Long) {
        writableDatabase.update(
            "recordings",
            ContentValues().apply { put("call_log_id", callLogId) },
            "id = ?",
            arrayOf(id.toString()),
        )
    }

    /** Tüm kayıtlar, yeniden eskiye. */
    fun all(): List<StoredRecording> = readableDatabase.rawQuery(
        """
        SELECT id, file_path, number_raw, direction, started_at, duration_ms, size_bytes, call_log_id, silence
        FROM recordings ORDER BY started_at DESC, id DESC
        """.trimIndent(),
        null,
    ).use { c ->
        buildList {
            while (c.moveToNext()) {
                add(
                    StoredRecording(
                        id = c.getLong(0),
                        filePath = c.getString(1),
                        number = c.getString(2).orEmpty(),
                        direction = c.getString(3),
                        startedAt = c.getLong(4),
                        durationMs = c.getLong(5),
                        sizeBytes = c.getLong(6),
                        callLogId = if (c.isNull(7)) null else c.getLong(7),
                        silence = c.getString(8),
                    ),
                )
            }
        }
    }

    fun recordedCalls(): RecordedCalls {
        val (matched, unmatched) = all().partition { it.callLogId != null }
        return RecordedCalls(matched.associate { it.callLogId!! to it.id }, unmatched)
    }

    /** Dosyayı, sonra satırı siler. Dosya silinemezse satır kalır ki kayıt listede görünmeye devam etsin. */
    fun delete(recording: StoredRecording): Boolean {
        val file = File(recording.filePath)
        if (file.exists() && !file.delete()) return false
        writableDatabase.delete("recordings", "id = ?", arrayOf(recording.id.toString()))
        return true
    }

    /** Otomatik kayıt için seçilen kişilerin anahtarları. */
    fun autoRecordKeys(): List<String> =
        readableDatabase.rawQuery("SELECT contact_lookup FROM auto_record_rules", null).use { c ->
            buildList { while (c.moveToNext()) add(c.getString(0)) }
        }

    fun addAutoRecordKey(key: String) {
        writableDatabase.insertWithOnConflict(
            "auto_record_rules",
            null,
            ContentValues().apply { put("contact_lookup", key) },
            SQLiteDatabase.CONFLICT_IGNORE,
        )
    }

    fun removeAutoRecordKey(key: String) {
        writableDatabase.delete("auto_record_rules", "contact_lookup = ?", arrayOf(key))
    }

    companion object {
        private const val VERSION = 2

        @Volatile private var instance: RecordingsDb? = null

        fun get(context: Context): RecordingsDb = instance ?: synchronized(this) {
            instance ?: RecordingsDb(context.applicationContext).also { instance = it }
        }
    }
}
