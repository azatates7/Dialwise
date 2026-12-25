import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { FEATURES } from '../../app/features';
import { TKey, useI18n } from '../../i18n';
import { useTheme } from '../../theme';

const ALL: [TKey, TKey][] = [
  ['privacy.noCollectionTitle', 'privacy.noCollection'],
  ['privacy.accessTitle', 'privacy.access'],
  ['privacy.recordingsTitle', 'privacy.recordings'],
  ['privacy.backupTitle', 'privacy.backup'],
  ['privacy.deleteTitle', 'privacy.delete'],
  ['privacy.responsibilityTitle', 'privacy.responsibility'],
  ['privacy.contactTitle', 'privacy.contact'],
];

// Sorumluluk bölümü yalnızca arama kaydıyla ilgili.
const SECTIONS = ALL.filter(([title]) => FEATURES.calls || title !== 'privacy.responsibilityTitle');

/** Gizlilik politikası. Metin değişirse `npm run privacy` yayınlanan kopyaları günceller. */
export function PrivacyScreen() {
  const { colors } = useTheme();
  const { t } = useI18n();
  const params = { appName: t('app.name') };
  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.content}>
      <Text style={{ color: colors.textSecondary }}>{t('privacy.updated')}</Text>
      {SECTIONS.map(([title, body]) => (
        <View key={title} style={styles.section}>
          <Text accessibilityRole="header" style={[styles.title, { color: colors.textPrimary }]}>
            {t(title)}
          </Text>
          <Text selectable style={[styles.body, { color: colors.textPrimary }]}>
            {t(body, params)}
          </Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 32 },
  section: { marginTop: 20, gap: 6 },
  title: { fontSize: 18, fontWeight: '600' },
  body: { fontSize: 16, lineHeight: 23 },
});
