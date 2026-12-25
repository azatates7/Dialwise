import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { useTheme } from '../theme';

/** Kartların üstündeki küçük başlık: gün, "Notlar", "Son aramalar". */
export function SectionTitle({ title }: { title: string }) {
  const { colors } = useTheme();
  return (
    <Text style={[styles.title, { color: colors.textSecondary, backgroundColor: colors.background }]}>{title}</Text>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 14, fontWeight: '600', paddingHorizontal: 24, paddingTop: 16, paddingBottom: 8 },
});
