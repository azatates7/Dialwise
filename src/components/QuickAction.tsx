import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../theme';
import { Icon, IconName } from './Icon';

type Props = {
  icon: IconName;
  label: string;
  /** call: yeşil, message: açık mavi, verilmezse beyaz. */
  kind?: 'call' | 'message';
  onPress: () => void;
};

/** Kişi sayfalarının büyük düğmesi: Ara, Mesaj, Paylaş, Düzenle. */
export function QuickAction({ icon, label, kind, onPress }: Props) {
  const { colors } = useTheme();
  const [background, color] =
    kind === 'call'
      ? [colors.callGreen, colors.onAccent]
      : kind === 'message'
      ? [colors.accentSoft, colors.accent]
      : [colors.surface, colors.textPrimary];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.action, pressed && styles.pressed]}
    >
      <View style={[styles.pill, { backgroundColor: background }]}>
        <Icon name={icon} color={color} size={24} />
      </View>
      <Text style={[styles.label, { color: colors.textPrimary }]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  action: { flex: 1, alignItems: 'center', gap: 8 },
  pill: { alignSelf: 'stretch', height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 14 },
  pressed: { opacity: 0.6 },
});
