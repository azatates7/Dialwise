import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { dayHeader, formatDuration, formatTime, useI18n } from '../i18n';
import type { CallLogEntry } from '../native/CallLog';
import { typeInfo } from '../screens/recents/callLogView';
import { useTheme } from '../theme';
import { Icon } from './Icon';

/** Detay sayfalarındaki geçmiş satırı: yön, tarih, saat ve süre. */
export function HistoryRow({ entry }: { entry: CallLogEntry }) {
  const { colors } = useTheme();
  const { t, lang } = useI18n();
  const { icon, label } = typeInfo(entry.type);
  const missed = entry.type === 'missed';
  const date = new Date(entry.date);
  const day = dayHeader(date, new Date(), lang, { today: t('common.today'), yesterday: t('common.yesterday') });
  return (
    <View style={[styles.row, { backgroundColor: colors.surface }]}>
      <Icon name={icon} color={missed ? colors.missed : colors.textSecondary} size={20} />
      <View style={styles.texts}>
        <Text style={[styles.title, { color: missed ? colors.missed : colors.textPrimary }]}>{t(label)}</Text>
        <Text style={{ color: colors.textSecondary }}>{`${day}, ${formatTime(date, lang)}`}</Text>
      </View>
      {entry.duration > 0 && (
        <Text style={{ color: colors.textSecondary }}>{formatDuration(entry.duration, lang)}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 20, minHeight: 64 },
  texts: { flex: 1, gap: 2 },
  title: { fontSize: 16 },
});
