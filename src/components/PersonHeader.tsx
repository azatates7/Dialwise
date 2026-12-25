import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../theme';
import { Avatar } from './Avatar';

type Props = {
  /** Kayıtlı değilse boş. */
  name: string;
  photo?: string;
  title: string;
  detail?: string;
  /** Sağdaki düğme. */
  children?: React.ReactNode;
};

/** Kişi ve arama detayı sayfalarının başı. */
export function PersonHeader({ name, photo, title, detail, children }: Props) {
  const { colors } = useTheme();
  return (
    <View style={styles.header}>
      <Avatar name={name} photo={photo} size={76} />
      <View style={styles.texts}>
        <Text accessibilityRole="header" style={[styles.title, { color: colors.textPrimary }]} numberOfLines={3}>
          {title}
        </Text>
        {detail && <Text style={[styles.detail, { color: colors.textSecondary }]}>{detail}</Text>}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 18, paddingLeft: 20, paddingRight: 12, paddingBottom: 20 },
  texts: { flex: 1, gap: 4 },
  title: { fontSize: 26, fontWeight: '600' },
  detail: { fontSize: 15 },
});
