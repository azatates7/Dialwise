import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { NavigationProp, useNavigation } from '@react-navigation/native';
import type { RootStackParamList } from '../../app/navigation';
import { useDefaultDialer } from '../../hooks/UseDefaultDialer';
import { TKey, useI18n } from '../../i18n';
import { CallControl, PhoneAccount } from '../../native/CallControl';
import { refreshContacts } from '../../store/contacts';
import { appVersion, LanguageSetting, updateSettings, useSettings } from '../../store/settings';
import { useTheme } from '../../theme';
import { RecordingSettings } from './RecordingSettings';
import { Choice, LinkRow, settingStyles, Toggle } from './SettingRows';

const LANGUAGES: [LanguageSetting, TKey][] = [
  ['system', 'settings.languageSystem'],
  ['tr', 'settings.languageTurkish'],
  ['en', 'settings.languageEnglish'],
];

/** Ayarlar: "Arama" ve en altta "Arama kaydı" bölümü. Tema sistemi takip eder. */
export function SettingsScreen() {
  const { colors } = useTheme();
  const { t } = useI18n();
  const settings = useSettings();
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();
  const { isDefault, request } = useDefaultDialer();
  const [accounts, setAccounts] = useState<PhoneAccount[]>([]);

  useEffect(() => {
    CallControl.getPhoneAccounts()
      .then(setAccounts)
      .catch(() => undefined);
  }, []);

  // Kayıtlı SIM çıkarılmışsa seçim "her aramada sor" gibi davranır; ekranda da öyle görünür.
  const selectedSim = accounts.some(a => a.id === settings.defaultSim) ? settings.defaultSim : null;

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.content}>
      <Text style={[settingStyles.section, { color: colors.textSecondary }]}>{t('settings.calls')}</Text>
      <View style={[settingStyles.card, { backgroundColor: colors.surface }]}>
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
              style={styles.set}>
              <Text style={[styles.setText, { color: colors.accent }]}>{t('settings.set')}</Text>
            </Pressable>
          )}
        </View>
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
      <Text style={[settingStyles.section, { color: colors.textSecondary }]}>{t('settings.language')}</Text>
      <View style={[settingStyles.card, { backgroundColor: colors.surface }]}>
        {LANGUAGES.map(([language, title]) => (
          <Choice
            key={language}
            title={t(title)}
            selected={settings.language === language}
            onPress={() => {
              updateSettings({ language });
              // Rehberin sırası dile bağlı.
              refreshContacts();
            }}
          />
        ))}
      </View>

      <RecordingSettings />

      <Text style={[settingStyles.section, { color: colors.textSecondary }]}>{t('settings.about')}</Text>
      <View style={[settingStyles.card, { backgroundColor: colors.surface }]}>
        <LinkRow title={t('privacy.title')} onPress={() => navigation.navigate('Privacy')} />
        <View style={settingStyles.row}>
          <View style={settingStyles.texts}>
            <Text style={[settingStyles.title, { color: colors.textPrimary }]}>{t('settings.version')}</Text>
            <Text style={{ color: colors.textSecondary }}>{appVersion()}</Text>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 12, paddingBottom: 32 },
  set: { paddingVertical: 10, paddingLeft: 10 },
  setText: { fontSize: 16, fontWeight: '600' },
});
