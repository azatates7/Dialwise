package com.azatates.dialwise

import android.content.Intent
import android.net.Uri
import android.os.Bundle
import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.fabricEnabled
import com.facebook.react.defaults.DefaultReactActivityDelegate

class MainActivity : ReactActivity() {

  /** Çevirme (DIAL) isteğini JS'e iletir: React Native yalnızca VIEW intent'lerinin adresini taşıyor. */
  private fun dialAsView(intent: Intent?) {
    if (intent?.action == Intent.ACTION_DIAL) {
      intent.action = Intent.ACTION_VIEW
      if (intent.data == null) intent.data = Uri.parse("tel:")
    }
  }

  override fun onCreate(savedInstanceState: Bundle?) {
    dialAsView(intent)
    // react-native-screens ekranlarını sistemin geri yüklemesini desteklemiyor.
    super.onCreate(null)
  }

  override fun onNewIntent(intent: Intent) {
    dialAsView(intent)
    super.onNewIntent(intent)
  }

  /**
   * Returns the name of the main component registered from JavaScript. This is used to schedule
   * rendering of the component.
   */
  override fun getMainComponentName(): String = "Dialwise"

  /**
   * Returns the instance of the [ReactActivityDelegate]. We use [DefaultReactActivityDelegate]
   * which allows you to enable New Architecture with a single boolean flags [fabricEnabled]
   */
  override fun createReactActivityDelegate(): ReactActivityDelegate =
      DefaultReactActivityDelegate(this, mainComponentName, fabricEnabled)
}
