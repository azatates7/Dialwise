package com.azatates.dialwise.transfer

import com.azatates.dialwise.followup.BackupNote
import org.json.JSONArray
import org.json.JSONObject

/** Not yedeğinin dosya biçimi. Ses kayıtları ve kayıt listesi hiçbir zaman eklenmez. */
object NotesBackup {

    private const val TYPE = "dialwise-notes"
    private const val VERSION = 1

    fun write(notes: List<BackupNote>): ByteArray {
        val items = JSONArray()
        notes.forEach {
            items.put(JSONObject().put("number", it.number).put("text", it.text).put("createdAt", it.createdAt))
        }
        return JSONObject().put("type", TYPE).put("version", VERSION).put("notes", items).toString(2).toByteArray()
    }

    /** Dosya bir not yedeği değilse hata verir. */
    fun read(content: ByteArray): List<BackupNote> {
        val root = JSONObject(content.toString(Charsets.UTF_8).removePrefix("\uFEFF"))
        require(root.optString("type") == TYPE) { "Not a notes backup" }
        require(root.getInt("version") <= VERSION) { "The backup was made by a newer version" }
        val items = root.getJSONArray("notes")
        return (0 until items.length()).map { items.getJSONObject(it) }
            .map { BackupNote(it.getString("number"), it.getString("text"), it.getLong("createdAt")) }
            .filter { it.number.isNotBlank() && it.text.isNotBlank() }
    }
}
