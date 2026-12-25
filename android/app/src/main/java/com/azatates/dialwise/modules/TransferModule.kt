package com.azatates.dialwise.modules

import android.accounts.Account
import android.app.Activity
import android.content.ClipData
import android.content.Intent
import android.graphics.ImageDecoder
import android.net.Uri
import android.provider.ContactsContract.CommonDataKinds.Phone
import android.provider.ContactsContract.Contacts
import androidx.core.content.FileProvider
import com.azatates.dialwise.contacts.ContactLookup
import com.azatates.dialwise.contacts.ContactPhotos
import com.azatates.dialwise.contacts.ContactRecord
import com.azatates.dialwise.contacts.ContactWriter
import com.azatates.dialwise.contacts.SimContacts
import com.azatates.dialwise.contacts.VCardParser
import com.azatates.dialwise.followup.FollowUpsDb
import com.azatates.dialwise.specs.NativeTransferSpec
import com.azatates.dialwise.transfer.ContactsExport
import com.azatates.dialwise.transfer.ImportFile
import com.azatates.dialwise.transfer.NotesBackup
import com.facebook.react.bridge.BaseActivityEventListener
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReadableArray
import java.io.FileNotFoundException
import java.nio.ByteBuffer
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.concurrent.Executors

/** Not yedeği, rehberi dosyaya aktarma ve dosyadan alma, kişi kartı paylaşma. */
class TransferModule(reactContext: ReactApplicationContext) : NativeTransferSpec(reactContext) {

    private class Request(val promise: Promise, val cancelled: Any, val onPicked: (Uri) -> Any?)

    private val context get() = reactApplicationContext
    private val resolver get() = context.contentResolver
    private val executor = Executors.newSingleThreadExecutor()
    private var pending: Request? = null

    /** Okunan ve onay bekleyen kişiler. */
    private var found: List<ContactRecord> = emptyList()

    private val activityListener = object : BaseActivityEventListener() {
        override fun onActivityResult(activity: Activity, requestCode: Int, resultCode: Int, data: Intent?) {
            if (requestCode != REQUEST_CODE) return
            val request = pending ?: return
            pending = null
            val uri = data?.data?.takeIf { resultCode == Activity.RESULT_OK }
            if (uri == null) {
                request.promise.resolve(request.cancelled)
            } else {
                run(request.promise) { request.onPicked(uri) }
            }
        }
    }

    init {
        reactContext.addActivityEventListener(activityListener)
        executor.execute { ImportFile.shared(context).delete() }
    }

    override fun invalidate() {
        context.removeActivityEventListener(activityListener)
        pending = null
        executor.shutdown()
        super.invalidate()
    }

    override fun exportNotes(promise: Promise) = executor.execute {
        try {
            val notes = FollowUpsDb.get(context).backupNotes()
            save(promise, notes.size, "application/json", "json", "notes") { NotesBackup.write(notes) to notes.size }
        } catch (e: Exception) {
            promise.reject(ERROR, e.message, e)
        }
    }

    override fun importNotes(promise: Promise) = pick(openIntent(), promise, CANCELLED) { uri ->
        FollowUpsDb.get(context).restoreNotes(NotesBackup.read(ImportFile.read(context, uri))).toDouble()
    }

    override fun exportContacts(format: String, promise: Promise) = executor.execute {
        try {
            val card = format == "vcf"
            val count = resolver.query(Contacts.CONTENT_URI, arrayOf(Contacts._ID), null, null, null)
                ?.use { it.count } ?: 0
            save(promise, count, if (card) "text/x-vcard" else "text/plain", format, "contacts") {
                val export = if (card) ContactsExport.cards(context) else ContactsExport.numbers(context)
                export.content to export.count
            }
        } catch (e: Exception) {
            promise.reject(ERROR, e.message, e)
        }
    }

    override fun findInFile(promise: Promise) = pick(openIntent(), promise, CANCELLED) { uri ->
        prepare(cards(ImportFile.read(context, uri)))
    }

    override fun findInPending(promise: Promise) = run(promise) {
        val file = ImportFile.pending(context)
        prepare(cards(file.readBytes())).also { file.delete() }
    }

    override fun findInSim(promise: Promise) = run(promise) { prepare(SimContacts.read(context)) }

    override fun importFound(type: String, name: String, promise: Promise) = run(promise) {
        val records = found
        found = emptyList()
        ContactWriter.insertAll(context, records, if (type.isEmpty()) null else Account(name, type)).toDouble()
    }

    private fun cards(content: ByteArray) =
        VCardParser.parse(content).ifEmpty { throw IllegalArgumentException("Not a vCard file") }

    /** Rehberde aynı ad ve numaralarla zaten bulunan kişiler ayıklanır; aynı dosya iki kez alınabilir. */
    private fun prepare(records: List<ContactRecord>): Double {
        val known = HashSet<Pair<String, String>>()
        val columns = arrayOf(Phone.DISPLAY_NAME_PRIMARY, Phone.NUMBER)
        resolver.query(Phone.CONTENT_URI, columns, null, null, null)?.use { c ->
            while (c.moveToNext()) known.add(c.getString(0).orEmpty().trim() to digits(c.getString(1).orEmpty()))
        }
        found = records.distinct().filterNot { record ->
            record.phones.isNotEmpty() && record.phones.all { (record.name.trim() to digits(it.value)) in known }
        }.map { it.copy(photo = it.photo?.let(::shrink)) }
        return found.size.toDouble()
    }

    private fun digits(number: String) = number.filter(Char::isDigit).takeLast(10)

    /** Okunamayan fotoğraf kişinin eklenmesini engellemez. */
    private fun shrink(photo: ByteArray): ByteArray? =
        runCatching { ContactPhotos.jpeg(ImageDecoder.createSource(ByteBuffer.wrap(photo))) }.getOrNull()

    override fun shareCards(ids: ReadableArray, promise: Promise) = run(promise) {
        val keys = (0 until ids.size()).mapNotNull { ContactLookup.keyOf(context, ids.getDouble(it).toLong()) }
        check(keys.isNotEmpty()) { "Contact not found" }
        val file = ImportFile.shared(context)
        file.writeBytes(ContactsExport.cards(context, keys).content)
        val uri = FileProvider.getUriForFile(context, "${context.packageName}.fileprovider", file)
        val send = Intent(Intent.ACTION_SEND).setType("text/x-vcard").putExtra(Intent.EXTRA_STREAM, uri)
            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        // Okuma izninin seçiciden geçmesi için.
        send.clipData = ClipData.newRawUri(null, uri)
        activity().startActivity(Intent.createChooser(send, null))
        null
    }

    // ---- Dosya ----

    /** Yer seçtirir ve içeriği yazar. Yazılacak bir şey yoksa ekran açılmadan 0 döner. */
    private fun save(
        promise: Promise,
        available: Int,
        type: String,
        extension: String,
        name: String,
        content: () -> Pair<ByteArray, Int>,
    ) {
        if (available == 0) {
            promise.resolve(0.0)
            return
        }
        val date = SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date())
        val intent = Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(type)
            .putExtra(Intent.EXTRA_TITLE, "dialwise-$name-$date.$extension")
        pick(intent, promise, CANCELLED) { uri ->
            // Önce tamamı hazırlanır; okuma yarıda kalırsa dosyaya eksik veri yazılmaz.
            val (bytes, count) = content()
            write(uri, bytes)
            count.toDouble()
        }
    }

    /** Drive dosyaları kendi türüyle bildirmeyebildiği için hepsi gösterilir, içerik okununca denetlenir. */
    private fun openIntent() =
        Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*")

    private fun pick(intent: Intent, promise: Promise, cancelled: Any, onPicked: (Uri) -> Any?) {
        context.runOnUiQueueThread {
            try {
                check(pending == null) { "Another file is being picked" }
                pending = Request(promise, cancelled, onPicked)
                activity().startActivityForResult(intent, REQUEST_CODE)
            } catch (e: Exception) {
                if (pending?.promise === promise) pending = null
                promise.reject(ERROR, e.message, e)
            }
        }
    }

    /** "wt": var olan daha uzun bir dosyanın üzerine yazılırsa sonunda eski veri kalmaz. */
    private fun write(uri: Uri, content: ByteArray) {
        val stream = try {
            resolver.openOutputStream(uri, "wt")
        } catch (e: FileNotFoundException) {
            resolver.openOutputStream(uri, "w")
        }
        checkNotNull(stream) { "Could not open the file" }.use { it.write(content) }
    }

    // ---- Yardımcılar ----

    private fun activity(): Activity = checkNotNull(context.currentActivity) { "No activity" }

    private fun run(promise: Promise, block: () -> Any?) = executor.execute {
        try {
            promise.resolve(block())
        } catch (e: Exception) {
            promise.reject(ERROR, e.message, e)
        }
    }

    companion object {
        const val NAME = NativeTransferSpec.NAME
        private const val ERROR = "E_TRANSFER"
        private const val REQUEST_CODE = 4102
        private const val CANCELLED = -1.0
    }
}
