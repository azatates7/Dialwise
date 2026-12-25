package com.azatates.dialwise.modules

import com.facebook.react.BaseReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.module.model.ReactModuleInfo
import com.facebook.react.module.model.ReactModuleInfoProvider

/** Uygulamanın tüm Turbo Module'leri burada kaydedilir. */
class DialwisePackage : BaseReactPackage() {

    override fun getModule(name: String, reactContext: ReactApplicationContext): NativeModule? =
        when (name) {
            DialerRoleModule.NAME -> DialerRoleModule(reactContext)
            CallControlModule.NAME -> CallControlModule(reactContext)
            CallLogModule.NAME -> CallLogModule(reactContext)
            ContactsModule.NAME -> ContactsModule(reactContext)
            AppSettingsModule.NAME -> AppSettingsModule(reactContext)
            RecordingsModule.NAME -> RecordingsModule(reactContext)
            BlockedNumbersModule.NAME -> BlockedNumbersModule(reactContext)
            FollowUpsModule.NAME -> FollowUpsModule(reactContext)
            TransferModule.NAME -> TransferModule(reactContext)
            ContactEditorModule.NAME -> ContactEditorModule(reactContext)
            else -> null
        }

    override fun getReactModuleInfoProvider(): ReactModuleInfoProvider = ReactModuleInfoProvider {
        listOf(
            DialerRoleModule.NAME,
            CallControlModule.NAME,
            CallLogModule.NAME,
            ContactsModule.NAME,
            AppSettingsModule.NAME,
            RecordingsModule.NAME,
            BlockedNumbersModule.NAME,
            FollowUpsModule.NAME,
            TransferModule.NAME,
            ContactEditorModule.NAME,
        ).associateWith { name ->
            ReactModuleInfo(
                name,
                name,
                false, // canOverrideExistingModule
                false, // needsEagerInit
                false, // isCxxModule
                true, // isTurboModule
            )
        }
    }
}