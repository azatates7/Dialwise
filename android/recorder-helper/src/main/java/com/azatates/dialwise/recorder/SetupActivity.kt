package com.azatates.dialwise.recorder

import android.Manifest
import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.provider.Settings
import android.view.View
import android.widget.Button
import android.widget.TextView

/** Kurulum: mikrofon izni ve erişilebilirlik servisi. İkisi de açıksa yapılacak bir şey kalmaz. */
class SetupActivity : Activity() {

    /** Sistem izni artık sormuyorsa uygulama ayarları açılır. */
    private var asked = false

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.setup)
        findViewById<Button>(R.id.mic_button).setOnClickListener { askMicrophone() }
        findViewById<Button>(R.id.access_button).setOnClickListener {
            startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS))
        }
        findViewById<Button>(R.id.info_button).setOnClickListener { openAppInfo() }
    }

    override fun onResume() {
        super.onResume()
        refresh()
    }

    override fun onRequestPermissionsResult(code: Int, permissions: Array<out String>, results: IntArray) {
        super.onRequestPermissionsResult(code, permissions, results)
        refresh()
    }

    private fun refresh() {
        val mic = RecorderService.hasMicPermission(this)
        val access = MicAccessService.isOn(this)
        findViewById<TextView>(R.id.status).setText(if (mic && access) R.string.status_ready else R.string.status_setup)
        findViewById<Button>(R.id.mic_button).show(!mic)
        findViewById<Button>(R.id.access_button).show(!access)
        findViewById<View>(R.id.restricted).show(!access)
        findViewById<TextView>(R.id.mic_title).setText(if (mic) R.string.mic_done else R.string.mic_title)
        findViewById<TextView>(R.id.access_title).setText(if (access) R.string.access_done else R.string.access_title)
    }

    private fun askMicrophone() {
        if (asked && !shouldShowRequestPermissionRationale(Manifest.permission.RECORD_AUDIO)) {
            openAppInfo()
        } else {
            asked = true
            requestPermissions(arrayOf(Manifest.permission.RECORD_AUDIO), 1)
        }
    }

    private fun openAppInfo() = startActivity(
        Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", packageName, null)),
    )

    private fun View.show(visible: Boolean) {
        visibility = if (visible) View.VISIBLE else View.GONE
    }
}
