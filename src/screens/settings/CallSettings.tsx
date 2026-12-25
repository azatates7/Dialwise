import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { FEATURES } from '../../app/features';
import { useDefaultDialer } from '../../hooks/UseDefaultDialer';
import { usePhoneAccounts } from '../../hooks/UsePhoneAccounts';
import { useI18n } from '../../i18n';
import { updateSettings, useSettings } from '../../store/settings';
import { useTheme } from '../../theme';
import { Choice, settingStyles, Toggle } from './SettingRows';

/** "Arama ve zil" bölümü. */
export function CallSettings() {
  const { colors } = useTheme();
  const { t } = useI18n();
  const settings = useSettings();
  const accounts = usePhoneAccounts();
  // Kayıtlı SIM çıkarılmışsa seçim "her aramada sor" gibi davranır; ekranda da öyle görünür.
  const selectedSim = accounts.some(a => a.id === settings.defaultSim) ? settings.defaultSim : null;

  return (
    <>
      <View style={[settingStyles.card, { backgroundColor: colors.surface }]}>
        {FEATURES.calls && <DefaultAppRow />}
        <Toggle
          title={t('settings.keypadTones')}
          value={settings.keypadTones}
          onChange={keypadTones => updateSettings({ keypadTones })}
        />
        <Toggle
          title={t('settings.swipe')}
          detail={t('settings.swipeDetail')}
          value={settings.swipeActions}
          onChange={swipeActions => updateSettings({ swipeActions })}
        />
        {FEATURES.calls && (
          <>
            <Toggle
              title={t('settings.avoidBluetooth')}
              detail={t('settings.avoidBluetoothDetail')}
              value={settings.avoidBluetooth}
              onChange={avoidBluetooth => updateSettings({ avoidBluetooth })}
            />
            <Toggle
              title={t('settings.flip')}
              detail={t('settings.flipDetail')}
              value={settings.flipToSilence}
              onChange={flipToSilence => updateSettings({ flipToSilence })}
            />
            <Toggle
              title={t('settings.lockNote')}
              detail={t('settings.lockNoteDetail')}
              value={settings.noteOnLockScreen}
              onChange={noteOnLockScreen => updateSettings({ noteOnLockScreen })}
            />
          </>
        )}
      </View>
      {accounts.length > 1 && (
        <>
          <Text style={[settingStyles.section, { color: colors.textSecondary }]}>{t('settings.sim')}</Text>
          <View style={[settingStyles.card, { backgroundColor: colors.surface }]}>
            <Choice
              title={t('settings.simAsk')}
              selected={selectedSim === null}
              onPress={() => updateSettings({ defaultSim: null })}
            />
            {accounts.map((account, i) => (
              <Choice
                key={account.id}
                title={account.label || `SIM ${i + 1}`}
                selected={selectedSim === account.id}
                onPress={() => updateSettings({ defaultSim: account.id })}
              />
            ))}
          </View>
        </>
      )}
    </>
  );
}

/** Varsayılan telefon uygulaması mı; değilse "Ayarla". */
export function DefaultAppRow() {
  const { colors } = useTheme();
  const { t } = useI18n();
  const { isDefault, request } = useDefaultDialer();
  return (
    <View style={settingStyles.row}>
      <View style={settingStyles.texts}>
        <Text style={[settingStyles.title, { color: colors.textPrimary }]}>{t('settings.defaultApp')}</Text>
        <Text style={{ color: colors.textSecondary }}>
          {t(isDefault ? 'settings.defaultOn' : 'settings.defaultOff', { appName: t('app.name') })}
        </Text>
      </View>
      {!isDefault && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('settings.set')}
          onPress={() => {
            request().catch(() => undefined);
          }}
          style={styles.set}
        >
          <Text style={[styles.setText, { color: colors.accent }]}>{t('settings.set')}</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  set: { paddingVertical: 10, paddingLeft: 10 },
  setText: { fontSize: 16, fontWeight: '600' },
});
