package com.azatates.dialwise.modules

import android.Manifest
import android.accounts.Account
import android.app.Activity
import android.content.ContentUris
import android.content.ContentValues
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.BitmapFactory
import android.media.RingtoneManager
import android.net.Uri
import android.provider.ContactsContract.CommonDataKinds.Email
import android.provider.ContactsContract.CommonDataKinds.Phone
import android.provider.ContactsContract.CommonDataKinds.StructuredPostal
import android.provider.ContactsContract.Contacts
import android.provider.ContactsContract.Data
import android.provider.MediaStore
import androidx.core.content.ContextCompat
import androidx.core.content.FileProvider
import androidx.core.content.pm.ShortcutInfoCompat
import androidx.core.content.pm.ShortcutManagerCompat
import androidx.core.graphics.drawable.IconCompat
import com.azatates.dialwise.R
import com.azatates.dialwise.contacts.ContactAccounts
import com.azatates.dialwise.contacts.ContactEdit
import com.azatates.dialwise.contacts.ContactEntry
import com.azatates.dialwise.contacts.ContactGroups
import com.azatates.dialwise.contacts.ContactLinks
import com.azatates.dialwise.contacts.ContactLookup
import com.azatates.dialwise.contacts.ContactPhotos
import com.azatates.dialwise.contacts.ContactReader
import com.azatates.dialwise.contacts.ContactRecord
import com.azatates.dialwise.contacts.ContactWriter
import com.azatates.dialwise.contacts.EntryEdit
import com.azatates.dialwise.contacts.EntryKind
import com.azatates.dialwise.contacts.PickContactActivity
import com.azatates.dialwise.followup.Birthdays
import com.azatates.dialwise.specs.NativeContactEditorSpec
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.BaseActivityEventListener
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReadableArray
import com.facebook.react.bridge.ReadableMap
import com.facebook.react.bridge.WritableArray
import java.util.concurrent.Executors

/** Kişi ekleme, düzenleme, silme, birleştirme ve gruplar. */
class ContactEditorModule(reactContext: ReactApplicationContext) : NativeContactEditorSpec(reactContext) {

    private class Request(val promise: Promise, val cancelled: Any, val onResult: (Intent?) -> Any?)

    private val context get() = reactApplicationContext
    private val executor = Executors.newSingleThreadExecutor()
    private var pending: Request? = null

    private val activityListener = object : BaseActivityEventListener() {
        override fun onActivityResult(activity: Activity, requestCode: Int, resultCode: Int, data: Intent?) {
            if (requestCode != REQUEST_CODE) return
            val request = pending ?: return
            pending = null
            if (resultCode == Activity.RESULT_OK) {
                run(request.promise) { request.onResult(data) }
            } else {
                request.promise.resolve(request.cancelled)
            }
        }
    }

    init {
        reactContext.addActivityEventListener(activityListener)
        executor.execute { ContactPhotos.clear(reactContext) }
    }

    override fun invalidate() {
        context.removeActivityEventListener(activityListener)
        pending = null
        executor.shutdown()
        super.invalidate()
    }

    // ---- Kişi ----

    override fun getCard(id: Double, promise: Promise) = run(promise, Manifest.permission.READ_CONTACTS) {
        ContactReader.card(context, id.toLong())
    }

    override fun fieldTypes(kind: String): WritableArray {
        val (entry, types) = when (kind) {
            "email" -> EntryKind.EMAIL to listOf(Email.TYPE_HOME, Email.TYPE_WORK, Email.TYPE_OTHER)
            "address" ->
                EntryKind.ADDRESS to
                    listOf(StructuredPostal.TYPE_HOME, StructuredPostal.TYPE_WORK, StructuredPostal.TYPE_OTHER)
            else -> EntryKind.PHONE to listOf(Phone.TYPE_MOBILE, Phone.TYPE_HOME, Phone.TYPE_WORK, Phone.TYPE_OTHER)
        }
        return Arguments.createArray().apply {
            types.forEach { type ->
                pushMap(
                    Arguments.createMap().apply {
                        putInt("type", type)
                        putString("label", ContactReader.label(context, entry, type, null))
                    },
                )
            }
        }
    }

    override fun accounts(promise: Promise) = run(promise, Manifest.permission.READ_CONTACTS) {
        Arguments.createArray().apply {
            fun add(type: String, name: String) = pushMap(
                Arguments.createMap().apply {
                    putString("type", type)
                    putString("name", name)
                },
            )
            val default = ContactAccounts.systemDefault(context)
            add("", default?.name.orEmpty())
            ContactAccounts.cloud(context).filter { it != default }.forEach { add(it.type, it.name) }
        }
    }

    override fun save(form: ReadableMap, promise: Promise) = write(promise) {
        val id = form.getDouble("id").toLong()
        val entries = listOf("phones" to EntryKind.PHONE, "emails" to EntryKind.EMAIL, "addresses" to EntryKind.ADDRESS, "websites" to EntryKind.WEBSITE)
            .flatMap { (key, kind) -> form.getArray(key).maps().map { it.toEdit(kind) } }
        fun entriesOf(kind: EntryKind) = entries.filter { it.kind == kind }.map { it.entry }
        fun text(key: String) = form.getString(key).orEmpty().trim()
        val photo = when (val address = text("photo")) {
            "" -> null
            "remove" -> ByteArray(0)
            else -> ContactPhotos.read(context, address)
        }
        val record = ContactRecord(
            name = text("name"),
            phones = entriesOf(EntryKind.PHONE),
            emails = entriesOf(EntryKind.EMAIL),
            addresses = entriesOf(EntryKind.ADDRESS),
            websites = entriesOf(EntryKind.WEBSITE),
            company = text("company"),
            title = text("title"),
            birthday = text("birthday"),
            note = text("note"),
            photo = photo?.takeIf { it.isNotEmpty() },
        )
        val saved = if (id == 0L) {
            val account = form.getMap("account")
            val type = account?.getString("type").orEmpty()
            val name = account?.getString("name").orEmpty()
            ContactWriter.insert(context, record, if (type.isEmpty()) null else Account(name, type))
        } else {
            ContactWriter.update(context, id, ContactEdit(record, entries, form.getArray("removed").longs(), photo))
        }
        saved.toDouble()
    }

    override fun remove(ids: ReadableArray, promise: Promise) = write(promise) {
        ContactWriter.delete(context, ids.longs()).toDouble()
    }

    override fun merge(ids: ReadableArray, promise: Promise) = write(promise) {
        ContactWriter.merge(context, ids.longs()).toDouble()
    }

    // ---- Fotoğraf, zil sesi, kısayol, diğer uygulamalar ----

    override fun pickPhoto(camera: Boolean, promise: Promise) {
        if (!camera) {
            val gallery = Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/*")
            launch(gallery, promise, "") { data -> ContactPhotos.prepare(context, checkNotNull(data?.data)) }
            return
        }
        val target = ContactPhotos.cameraFile(context)
        val uri = FileProvider.getUriForFile(context, "${context.packageName}.fileprovider", target)
        val capture = Intent(MediaStore.ACTION_IMAGE_CAPTURE).putExtra(MediaStore.EXTRA_OUTPUT, uri)
            .addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION or Intent.FLAG_GRANT_READ_URI_PERMISSION)
        launch(capture, promise, "") { ContactPhotos.prepare(context, uri).also { target.delete() } }
    }

    override fun pickRingtone(id: Double, promise: Promise) = write(promise, resolve = false) {
        val uri = ContentUris.withAppendedId(Contacts.CONTENT_URI, id.toLong())
        val current = context.contentResolver.query(uri, arrayOf(Contacts.CUSTOM_RINGTONE), null, null, null)
            ?.use { if (it.moveToFirst()) it.getString(0) else null }?.takeIf { it.isNotEmpty() }?.let(Uri::parse)
        val default = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE)
        val picker = Intent(RingtoneManager.ACTION_RINGTONE_PICKER)
            .putExtra(RingtoneManager.EXTRA_RINGTONE_TYPE, RingtoneManager.TYPE_RINGTONE)
            .putExtra(RingtoneManager.EXTRA_RINGTONE_SHOW_DEFAULT, true)
            .putExtra(RingtoneManager.EXTRA_RINGTONE_SHOW_SILENT, false)
            .putExtra(RingtoneManager.EXTRA_RINGTONE_EXISTING_URI, current ?: default)
        launch(picker, promise, false) { data ->
            @Suppress("DEPRECATION")
            val chosen = data?.getParcelableExtra<Uri>(RingtoneManager.EXTRA_RINGTONE_PICKED_URI)
            val value = chosen?.takeUnless { it == default }?.toString()
            val values = ContentValues().apply { put(Contacts.CUSTOM_RINGTONE, value) }
            check(context.contentResolver.update(uri, values, null, null) > 0) { "Contact not found" }
            true
        }
    }

    override fun addShortcut(id: Double, promise: Promise) = run(promise, Manifest.permission.READ_CONTACTS) {
        if (!ShortcutManagerCompat.isRequestPinShortcutSupported(context)) return@run false
        val uri = ContentUris.withAppendedId(Contacts.CONTENT_URI, id.toLong())
        val name = context.contentResolver.query(uri, arrayOf(Contacts.DISPLAY_NAME_PRIMARY), null, null, null)
            ?.use { if (it.moveToFirst()) it.getString(0) else null }
        val key = ContactLookup.keyOf(context, id.toLong())
        check(!name.isNullOrBlank() && key != null) { "Contact not found" }
        val photo = Contacts.openContactPhotoInputStream(context.contentResolver, uri, false)
            ?.use(BitmapFactory::decodeStream)
        val icon = photo?.let(IconCompat::createWithBitmap) ?: IconCompat.createWithResource(context, R.mipmap.ic_launcher_round)
        val shortcut = ShortcutInfoCompat.Builder(context, "contact:$key")
            .setShortLabel(name!!).setIcon(icon)
            .setIntent(ContactLinks.intent(context, ContactLinks.lookup(key!!))).build()
        ShortcutManagerCompat.requestPinShortcut(context, shortcut, null)
    }

    override fun openLink(id: Double, promise: Promise) = run(promise, Manifest.permission.READ_CONTACTS) {
        val row = ContentUris.withAppendedId(Data.CONTENT_URI, id.toLong())
        val mime = context.contentResolver.query(row, arrayOf(Data.MIMETYPE), null, null, null)
            ?.use { if (it.moveToFirst()) it.getString(0) else null }
        activity().startActivity(ContactReader.linkIntent(id.toLong(), checkNotNull(mime) { "Not found" }))
        null
    }

    // ---- Gruplar ----

    override fun groups(promise: Promise) = run(promise, Manifest.permission.READ_CONTACTS) {
        Arguments.createArray().apply {
            ContactGroups.list(context).forEach { group ->
                pushMap(
                    Arguments.createMap().apply {
                        putString("title", group.title)
                        putArray("members", Arguments.createArray().apply { group.members.forEach { pushDouble(it.toDouble()) } })
                    },
                )
            }
        }
    }

    override fun createGroup(title: String, promise: Promise) = write(promise) {
        ContactGroups.create(context, title)
        null
    }

    override fun renameGroup(title: String, next: String, promise: Promise) = write(promise) {
        ContactGroups.rename(context, title, next)
        null
    }

    override fun deleteGroup(title: String, promise: Promise) = write(promise) {
        ContactGroups.delete(context, title)
        null
    }

    override fun setGroupMember(title: String, ids: ReadableArray, member: Boolean, promise: Promise) = write(promise) {
        ContactGroups.setMember(context, title, ids.longs(), member)
        null
    }

    // ---- Diğer ----

    override fun updateBirthdayAlarm() = executor.execute { Birthdays.schedule(context) }

    override fun finishPick(id: Double, number: String) {
        val activity = context.currentActivity as? PickContactActivity ?: return
        executor.execute { activity.finishWith(id.toLong(), number) }
    }

    // ---- Yardımcılar ----

    private fun activity(): Activity = checkNotNull(context.currentActivity) { "No activity" }

    private fun launch(intent: Intent, promise: Promise, cancelled: Any, onResult: (Intent?) -> Any?) {
        context.runOnUiQueueThread {
            try {
                check(pending == null) { "Another picker is open" }
                pending = Request(promise, cancelled, onResult)
                activity().startActivityForResult(intent, REQUEST_CODE)
            } catch (e: Exception) {
                if (pending?.promise === promise) pending = null
                promise.reject(ERROR, e.message, e)
            }
        }
    }

    private fun write(promise: Promise, resolve: Boolean = true, block: () -> Any?) =
        run(promise, Manifest.permission.WRITE_CONTACTS, resolve, block)

    private fun run(promise: Promise, permission: String? = null, resolve: Boolean = true, block: () -> Any?) {
        if (permission != null &&
            ContextCompat.checkSelfPermission(context, permission) != PackageManager.PERMISSION_GRANTED
        ) {
            promise.reject("E_PERMISSION", "$permission is not granted")
            return
        }
        executor.execute {
            try {
                val result = block()
                if (resolve) promise.resolve(result)
            } catch (e: Exception) {
                promise.reject(ERROR, e.message, e)
            }
        }
    }

    private fun ReadableArray?.maps(): List<ReadableMap> =
        if (this == null) emptyList() else (0 until size()).mapNotNull(::getMap)

    private fun ReadableArray?.longs(): List<Long> =
        if (this == null) emptyList() else (0 until size()).map { getDouble(it).toLong() }

    /** Hazır türün adı kaydedilmez; dil değişince eski dilde kalırdı. */
    private fun ReadableMap.toEdit(kind: EntryKind): EntryEdit {
        val type = getInt("type")
        val label = if (type == 0) getString("label").orEmpty() else ""
        return EntryEdit(kind, getArray("ids").longs(), ContactEntry(getString("value").orEmpty().trim(), type, label))
    }

    companion object {
        const val NAME = NativeContactEditorSpec.NAME
        private const val ERROR = "E_CONTACT_EDITOR"
        private const val REQUEST_CODE = 4103
    }
}
