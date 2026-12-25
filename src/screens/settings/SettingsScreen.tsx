import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { NavigationProp, useNavigation } from '@react-navigation/native';
import { FEATURES } from '../../app/features';
import type { RootStackParamList, SettingsSectionId } from '../../app/navigation';
import { Icon, IconName } from '../../components/Icon';
import { Notice } from '../../components/Notice';
import { SearchField } from '../../components/SearchField';
import { useDefaultDialer } from '../../hooks/UseDefaultDialer';
import { usePhoneAccounts } from '../../hooks/UsePhoneAccounts';
import { TKey, useI18n } from '../../i18n';
import { useBlockedNumbers } from '../../store/blockedNumbers';
import { appVersion, Settings, useSettings } from '../../store/settings';
import { useTheme } from '../../theme';
import { DefaultAppRow } from './CallSettings';
import { LinkRow, settingStyles } from './SettingRows';
import { SECTION_TITLES, searchSettings } from './settingsIndex';

/** tone: theme/colors içindeki renk sırası. */
type Section = { id: SettingsSectionId; icon: IconName; tone: number };
const CALL_SECTIONS: Section[] = [
  { id: 'calls', icon: 'ic_call', tone: 0 },
  ...(FEATURES.calls
    ? ([
        { id: 'blocking', icon: 'ic_shield', tone: 4 },
        { id: 'reminders', icon: 'ic_bell', tone: 6 },
        { id: 'recording', icon: 'ic_mic', tone: 1 },
      ] as const)
    : []),
];
const APP_SECTIONS: Section[] = [
  { id: 'contacts', icon: 'ic_person', tone: 3 },
  { id: 'backup', icon: 'ic_save', tone: 2 },
  { id: 'appearance', icon: 'ic_theme', tone: 0 },
  { id: 'language', icon: 'ic_globe', tone: 5 },
];
const RECORD_MODES: Record<Settings['autoRecord'], TKey> = {
  off: 'settings.off',
  all: 'settings.recordAll',
  unknown: 'settings.recordUnknown',
  selected: 'settings.recordSelected',
};
const LANGUAGE_NAMES: Record<Settings['language'], TKey> = {
  system: 'settings.languageSystem',
  tr: 'settings.languageTurkish',
  en: 'settings.languageEnglish',
};

const THEME_NAMES: Record<Settings['theme'], TKey> = {
  system: 'settings.themeSystem',
  light: 'settings.themeLight',
  dark: 'settings.themeDark',
};

/** Ayarlar'ın ilk sayfası: bölümler ve arama. Ayarların kendisi SettingsSectionScreen'dedir. */
export function SettingsScreen() {
  const { colors } = useTheme();
  const { t } = useI18n();
  const settings = useSettings();
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();
  const { isDefault } = useDefaultDialer();
  const blocked = useBlockedNumbers();
  const multiSim = usePhoneAccounts().length > 1;
  const [query, setQuery] = useState('');

  const open = (section: SettingsSectionId) => navigation.navigate('SettingsSection', { section });
  const details: Record<SettingsSectionId, string | undefined> = {
    calls: t('settings.callsDetail'),
    blocking:
      blocked.status !== 'ready'
        ? undefined
        : blocked.numbers.length > 0
        ? t('blocked.count', { count: blocked.numbers.length })
        : t('blocked.empty'),
    reminders: t(settings.rejectedReminder ? 'settings.reminderOn' : 'settings.reminderOff'),
    recording: t(RECORD_MODES[settings.autoRecord]),
    contacts: FEATURES.calls
      ? t(settings.frequentContacts ? 'settings.frequentOn' : 'settings.frequentOff')
      : t('birthday.setting'),
    backup: t('settings.backupDetail'),
    appearance: t(THEME_NAMES[settings.theme]),
    language: t(LANGUAGE_NAMES[settings.language]),
  };

  const section = [settingStyles.section, { color: colors.textSecondary }];
  const card = [settingStyles.card, { backgroundColor: colors.surface }];
  const rows = (sections: Section[]) => (
    <View style={card}>
      {sections.map(({ id, icon, tone }) => (
        <SectionRow
          key={id}
          title={t(SECTION_TITLES[id])}
          detail={details[id]}
          icon={icon}
          tone={tone}
          onPress={() => open(id)}
        />
      ))}
    </View>
  );
  const matches = query.trim() ? searchSettings(query, t, multiSim) : null;

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <SearchField value={query} onChange={setQuery} placeholder={t('settings.search')} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {matches ? (
          matches.length > 0 ? (
            <View style={[card, styles.results]}>
              {matches.map(match => (
                <LinkRow
                  key={match.title}
                  title={t(match.title)}
                  detail={t(SECTION_TITLES[match.section])}
                  onPress={() => open(match.section)}
                />
              ))}
            </View>
          ) : (
            <Notice text={t('common.noResults')} />
          )
        ) : (
          <>
            {!isDefault && (
              <View style={[card, styles.results]}>
                <DefaultAppRow />
              </View>
            )}
            <Text style={section}>{t('settings.calls')}</Text>
            {rows(CALL_SECTIONS)}
            <Text style={section}>{t('settings.app')}</Text>
            {rows(APP_SECTIONS)}
            <Text style={section}>{t('settings.about')}</Text>
            <View style={card}>
              <LinkRow title={t('privacy.title')} onPress={() => navigation.navigate('Privacy')} />
              <View style={settingStyles.row}>
                <View style={settingStyles.texts}>
                  <Text style={[settingStyles.title, { color: colors.textPrimary }]}>{t('settings.version')}</Text>
                  <Text style={{ color: colors.textSecondary }}>{appVersion()}</Text>
                </View>
              </View>
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

type SectionRowProps = { title: string; detail?: string; icon: IconName; tone: number; onPress: () => void };

function SectionRow({ title, detail, icon, tone, onPress }: SectionRowProps) {
  const { colors, tones } = useTheme();
  const { background, text } = tones[tone];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityValue={{ text: detail }}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={[styles.icon, { backgroundColor: background }]}>
        <Icon name={icon} color={text} size={22} />
      </View>
      <View style={settingStyles.texts}>
        <Text style={[settingStyles.title, { color: colors.textPrimary }]}>{title}</Text>
        {detail && <Text style={{ color: colors.textSecondary }}>{detail}</Text>}
      </View>
      <Icon name="ic_chevron" color={colors.textSecondary} size={22} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingTop: 4 },
  content: { flexGrow: 1, paddingHorizontal: 12, paddingBottom: 32 },
  results: { marginTop: 16 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: 64,
    paddingHorizontal: 16,
    paddingVertical: 9,
  },
  icon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.6 },
});
