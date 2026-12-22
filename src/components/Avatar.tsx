import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { toUpper, useI18n } from '../i18n';
import { useTheme } from '../theme';

/** Kişi fotoğrafı; yoksa isminin baş harfi. */
export function Avatar({ name, photo, size }: { name: string; photo: string; size: number }) {
  const { colors } = useTheme();
  const { lang } = useI18n();
  const shape = { width: size, height: size, borderRadius: size / 2 };
  if (photo) {
    return <Image source={{ uri: photo }} style={shape} />;
  }
  const initial = [...name.trim()][0] ?? '';
  return (
    <View style={[styles.circle, shape, { backgroundColor: colors.surfaceVariant }]}>
      <Text allowFontScaling={false} style={{ color: colors.textSecondary, fontSize: size * 0.42 }}>
        {toUpper(initial, lang)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { alignItems: 'center', justifyContent: 'center' },
});
