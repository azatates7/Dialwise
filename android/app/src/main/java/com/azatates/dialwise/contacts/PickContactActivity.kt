package com.azatates.dialwise.contacts

import android.app.Activity
import android.content.ContentUris
import android.content.Intent
import android.os.Bundle
import android.provider.ContactsContract.CommonDataKinds.Phone
import android.provider.ContactsContract.Contacts
import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.defaults.DefaultReactActivityDelegate

/** Başka bir uygulama kişi veya numara seçtirmek isteyince açılır; yalnızca seçilen kişi paylaşılır. */
class PickContactActivity : ReactActivity() {

    override fun getMainComponentName(): String = COMPONENT_NAME

    override fun createReactActivityDelegate(): ReactActivityDelegate = object : DefaultReactActivityDelegate(this, COMPONENT_NAME) {
        override fun getLaunchOptions() = Bundle().apply { putBoolean("phone", wantsPhone()) }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(null)
        setResult(Activity.RESULT_CANCELED)
    }

    private fun wantsPhone(): Boolean {
        val type = intent.type ?: intent.data?.let(contentResolver::getType)
        return type == Phone.CONTENT_TYPE || type == Phone.CONTENT_ITEM_TYPE
    }

    /** Ana thread'de çağrılmaz. number yalnızca numara istendiyse kullanılır. */
    fun finishWith(id: Long, number: String) {
        val uri = when {
            id == 0L -> null
            !wantsPhone() -> ContactLookup.keyOf(this, id)?.let { Contacts.getLookupUri(id, it) }
            else -> contentResolver.query(
                Phone.CONTENT_URI,
                arrayOf(Phone._ID),
                "${Phone.CONTACT_ID} = ? AND ${Phone.NUMBER} = ?",
                arrayOf(id.toString(), number),
                null,
            )?.use { if (it.moveToFirst()) ContentUris.withAppendedId(Phone.CONTENT_URI, it.getLong(0)) else null }
        }
        runOnUiThread {
            if (uri != null) {
                setResult(Activity.RESULT_OK, Intent().setData(uri).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION))
            }
            finish()
        }
    }

    companion object {
        const val COMPONENT_NAME = "PickContact"
    }
}
