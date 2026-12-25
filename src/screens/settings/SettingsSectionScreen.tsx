import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { NavigationProp, useNavigation } from '@react-navigation/native';
import { FEATURES } from '../../app/features';
import type { RootStackParamList, SettingsSectionId, SettingsSectionProps } from '../../app/navigation';
import { useRejectMessages } from '../../hooks/UseRejectMessages';
import { TKey, useI18n } from '../../i18n';
import { ContactEditor } from '../../native/ContactEditor';
import { useBlockedNumbers } from '../../store/blockedNumbers';
import { refreshContacts } from '../../store/contacts';
import { LanguageSetting, ThemeSetting, updateSettings, useSettings } from '../../store/settings';
import { useTheme } from '../../theme';
import { BackupSettings } from './BackupSettings';
import { CallSettings } from './CallSettings';
import { RecordingSettings } from './RecordingSettings';
import { RedialSettings } from './RedialSettings';
import { Choice, LinkRow, settingStyles, Toggle } from './SettingRows';

const LANGUAGES: [LanguageSetting, TKey][] = [
  ['system', 'settings.languageSystem'],
  ['tr', 'settings.languageTurkish'],
  ['en', 'settings.languageEnglish'],
];

const THEMES: [ThemeSetting, TKey][] = [
  ['system', 'settings.themeSystem'],
  ['light', 'settings.themeLight'],
  ['dark', 'settings.themeDark'],
];

const SECTIONS: Record<SettingsSectionId, React.ComponentType> = {
  calls: CallSettings,
  blocking: BlockingSettings,
  reminders: ReminderSettings,
  recording: RecordingSettings,
  contacts: ContactSettings,
  backup: BackupSettings,
  appearance: ThemeSettings,
  language: LanguageSettings,
};

/** Ayarlar'ın bir bölümü. */
export function SettingsSectionScreen({ route }: SettingsSectionProps) {
  const { colors } = useTheme();
  const Section = SECTIONS[route.params.section];
  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.content}>
      <Section />
    </ScrollView>
  );
}

function Card({ children }: { children: React.ReactNode }) {
  const { colors } = useTheme();
  return <View style={[settingStyles.card, { backgroundColor: colors.surface }]}>{children}</View>;
}

function BlockingSettings() {
  const { t } = useI18n();
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();
  const blocked = useBlockedNumbers();
  const { blockHidden } = useSettings();
  const rejectCount = useRejectMessages().length;
  return (
    <Card>
      <Toggle
        title={t('blocked.hidden')}
        detail={t('blocked.hiddenDetail')}
        value={blockHidden}
        onChange={value => updateSettings({ blockHidden: value })}
      />
      <LinkRow
        title={t('blocked.title')}
        detail={
          blocked.status === 'ready'
            ? blocked.numbers.length > 0
              ? t('blocked.count', { count: blocked.numbers.length })
              : t('blocked.empty')
            : undefined
        }
        onPress={() => navigation.navigate('BlockedNumbers')}
      />
      <LinkRow
        title={t('reject.title')}
        detail={rejectCount > 0 ? t('reject.count', { count: rejectCount }) : t('reject.none')}
        onPress={() => navigation.navigate('RejectMessages')}
      />
    </Card>
  );
}

function ReminderSettings() {
  const { t } = useI18n();
  const settings = useSettings();
  return (
    <>
      <Card>
        <Toggle
          title={t('followUp.rejected')}
          detail={t('followUp.rejectedDetail')}
          value={settings.rejectedReminder}
          onChange={rejectedReminder => updateSettings({ rejectedReminder })}
        />
      </Card>
      <RedialSettings />
    </>
  );
}

function ContactSettings() {
  const { t } = useI18n();
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();
  const settings = useSettings();
  const speedDialCount = Object.keys(settings.speedDial).length;
  return (
    <Card>
      {FEATURES.calls && (
        <Toggle
          title={t('settings.frequent')}
          detail={t('settings.frequentDetail')}
          value={settings.frequentContacts}
          onChange={frequentContacts => updateSettings({ frequentContacts })}
        />
      )}
      <LinkRow
        title={t('speed.title')}
        detail={speedDialCount > 0 ? t('speed.count', { count: speedDialCount }) : t('speed.none')}
        onPress={() => navigation.navigate('SpeedDial')}
      />
      <Toggle
        title={t('birthday.setting')}
        detail={t('birthday.settingDetail')}
        value={settings.birthdayReminder}
        onChange={birthdayReminder => {
          updateSettings({ birthdayReminder });
          ContactEditor.updateBirthdayAlarm();
        }}
      />
      {FEATURES.contactTools && (
        <>
          <LinkRow title={t('menu.groups')} onPress={() => navigation.navigate('Groups')} />
          <LinkRow title={t('menu.duplicates')} onPress={() => navigation.navigate('Duplicates')} />
        </>
      )}
    </Card>
  );
}

function ThemeSettings() {
  const { t } = useI18n();
  const settings = useSettings();
  return (
    <Card>
      {THEMES.map(([theme, title]) => (
        <Choice
          key={theme}
          title={t(title)}
          selected={settings.theme === theme}
          onPress={() => updateSettings({ theme })}
        />
      ))}
    </Card>
  );
}

function LanguageSettings() {
  const { t } = useI18n();
  const settings = useSettings();
  return (
    <Card>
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
    </Card>
  );
}

const styles = StyleSheet.create({ content: { paddingHorizontal: 12, paddingTop: 8, paddingBottom: 32 } });
