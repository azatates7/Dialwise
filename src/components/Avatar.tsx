import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { toUpper, useI18n } from '../i18n';
import { useTheme } from '../theme';
import { Icon } from './Icon';

/** İsim → renk sırası. Aynı kişi her ekranda aynı renktedir. */
function toneOf(name: string, count: number): number {
  let hash = 0;
  for (const char of name) {
    hash = (hash * 31 + (char.codePointAt(0) ?? 0)) % 100_003;
  }
  return hash % count;
}

/** Kişi fotoğrafı; yoksa renkli dairede baş harfi. İsim boşsa (kayıtsız numara) gri kişi ikonu. */
export function Avatar({ name, photo = '', size }: { name: string; photo?: string; size: number }) {
  const { colors, tones } = useTheme();
  const { lang } = useI18n();
  const shape = { width: size, height: size, borderRadius: size / 2 };
  if (photo) {
    return <Image source={{ uri: photo }} style={shape} fadeDuration={0} />;
  }
  const label = name.trim();
  if (!label) {
    return (
      <View style={[styles.circle, shape, { backgroundColor: colors.surfaceVariant }]}>
        <Icon name="ic_person" color={colors.textSecondary} size={size * 0.55} />
      </View>
    );
  }
  const tone = tones[toneOf(label, tones.length)];
  return (
    <View style={[styles.circle, shape, { backgroundColor: tone.background }]}>
      <Text allowFontScaling={false} style={[styles.initial, { color: tone.text, fontSize: size * 0.42 }]}>
        {toUpper([...label][0], lang)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { alignItems: 'center', justifyContent: 'center' },
  initial: { fontWeight: '600' },
});
