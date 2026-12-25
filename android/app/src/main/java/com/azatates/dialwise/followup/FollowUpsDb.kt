package com.azatates.dialwise.followup

import android.content.ContentValues
import android.content.Context
import android.database.Cursor
import android.database.sqlite.SQLiteDatabase
import android.database.sqlite.SQLiteOpenHelper

data class Note(val id: Long, val text: String, val createdAt: Long)

/** Yedek dosyasındaki not. number: uluslararası biçimde. */
data class BackupNote(val number: String, val text: String, val createdAt: Long)

/** number: notun kaydedildiği numara (uluslararası biçimde). name: kayıtlı değilse boş. */
data class NoteWithPerson(val note: Note, val number: String, val name: String)

data class Reminder(
    val id: Long = 0,
    val kind: String,
    val number: String,
    /** Aynı numaranın farklı yazımlarını (0555…, +90555…) eşleştirir. */
    val numberKey: String,
    /** Rehberdeki kişinin anahtarı; kayıtlı değilse boş. */
    val contactKey: String,
    val name: String,
    val note: String,
    val callAt: Long,
    val dueAt: Long,
) {
    companion object {
        /** Reddedilen aramaya dönüş yapılmadı. */
        const val REJECTED = "rejected"

        /** Kullanıcının cevapsız kalan arama için kurduğu hatırlatma. */
        const val CALLBACK = "callback"
    }
}

/** Arama notları ve bekleyen hatırlatmalar. */
class FollowUpsDb private constructor(context: Context) : SQLiteOpenHelper(context, "followups.db", null, 1) {

    override fun onCreate(db: SQLiteDatabase) {
        db.execSQL(
            """
            CREATE TABLE notes (
              id         INTEGER PRIMARY KEY AUTOINCREMENT,
              number_key TEXT NOT NULL,
              body       TEXT NOT NULL,
              created_at INTEGER NOT NULL
            )
            """.trimIndent(),
        )
        db.execSQL(
            """
            CREATE TABLE reminders (
              id          INTEGER PRIMARY KEY AUTOINCREMENT,
              kind        TEXT NOT NULL,
              number      TEXT NOT NULL,
              number_key  TEXT NOT NULL,
              contact_key TEXT NOT NULL,
              name        TEXT NOT NULL,
              note        TEXT NOT NULL,
              call_at     INTEGER NOT NULL,
              due_at      INTEGER NOT NULL
            )
            """.trimIndent(),
        )
        db.execSQL("CREATE INDEX idx_notes_number ON notes(number_key)")
    }

    override fun onUpgrade(db: SQLiteDatabase, oldVersion: Int, newVersion: Int) = Unit

    fun addNote(numberKey: String, text: String) {
        writableDatabase.insertOrThrow(
            "notes",
            null,
            ContentValues().apply {
                put("number_key", numberKey)
                put("body", text)
                put("created_at", System.currentTimeMillis())
            },
        )
    }

    /** Verilen numaraların notları, yeniden eskiye. */
    fun notes(numberKeys: List<String>): List<Note> = readableDatabase.rawQuery(
        "SELECT id, body, created_at FROM notes WHERE number_key IN (${marks(numberKeys)}) ORDER BY created_at DESC, id DESC",
        numberKeys.toTypedArray(),
    ).use { c -> buildList { while (c.moveToNext()) add(Note(c.getLong(0), c.getString(1), c.getLong(2))) } }

    /** Tüm notlar ve numaraları, yeniden eskiye. */
    fun allNotes(): List<Pair<Note, String>> = readableDatabase.rawQuery(
        "SELECT id, body, created_at, number_key FROM notes ORDER BY created_at DESC, id DESC",
        null,
    ).use { c ->
        buildList { while (c.moveToNext()) add(Note(c.getLong(0), c.getString(1), c.getLong(2)) to c.getString(3)) }
    }

    fun backupNotes(): List<BackupNote> = allNotes().map { (note, number) -> BackupNote(number, note.text, note.createdAt) }

    /** Telefonda olmayan notları ekler, eklenen sayısını döndürür. Hata olursa hiçbiri eklenmez. */
    fun restoreNotes(notes: List<BackupNote>): Int {
        val existing = backupNotes().toHashSet()
        val db = writableDatabase
        var added = 0
        db.beginTransaction()
        try {
            notes.filter(existing::add).forEach {
                db.insertOrThrow(
                    "notes",
                    null,
                    ContentValues().apply {
                        put("number_key", it.number)
                        put("body", it.text)
                        put("created_at", it.createdAt)
                    },
                )
                added++
            }
            db.setTransactionSuccessful()
        } finally {
            db.endTransaction()
        }
        return added
    }

    fun deleteNote(id: Long) {
        writableDatabase.delete("notes", "id = ?", arrayOf(id.toString()))
    }

    fun addReminder(r: Reminder): Long = writableDatabase.insertOrThrow(
        "reminders",
        null,
        ContentValues().apply {
            put("kind", r.kind)
            put("number", r.number)
            put("number_key", r.numberKey)
            put("contact_key", r.contactKey)
            put("name", r.name)
            put("note", r.note)
            put("call_at", r.callAt)
            put("due_at", r.dueAt)
        },
    )

    fun reminders(): List<Reminder> =
        readableDatabase.rawQuery("SELECT $COLUMNS FROM reminders ORDER BY due_at", null).use(::read)

    /** Hatırlatmayı alıp siler. Daha önce alındıysa null: aynı hatırlatma iki kez gösterilmez. */
    fun takeReminder(id: Long): Reminder? {
        val args = arrayOf(id.toString())
        val found = readableDatabase.rawQuery("SELECT $COLUMNS FROM reminders WHERE id = ?", args).use(::read)
        return found.firstOrNull()?.takeIf { writableDatabase.delete("reminders", "id = ?", args) == 1 }
    }

    private fun read(c: Cursor): List<Reminder> = buildList {
        while (c.moveToNext()) {
            add(
                Reminder(
                    id = c.getLong(0),
                    kind = c.getString(1),
                    number = c.getString(2),
                    numberKey = c.getString(3),
                    contactKey = c.getString(4),
                    name = c.getString(5),
                    note = c.getString(6),
                    callAt = c.getLong(7),
                    dueAt = c.getLong(8),
                ),
            )
        }
    }

    private fun marks(values: List<String>) = values.joinToString(",") { "?" }

    companion object {
        private const val COLUMNS = "id, kind, number, number_key, contact_key, name, note, call_at, due_at"

        @Volatile private var instance: FollowUpsDb? = null

        fun get(context: Context): FollowUpsDb = instance ?: synchronized(this) {
            instance ?: FollowUpsDb(context.applicationContext).also { instance = it }
        }
    }
}
