import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { useTheme } from '../theme';
import { Icon, IconName } from './Icon';

type Props = { icon: IconName; label: string; color: string; onPress: () => void };

/** İkon ve altında kısa etiket: Ara, Mesaj, Detay. */
export function ActionButton({ icon, label, color, onPress }: Props) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
    >
      <Icon name={icon} color={color} size={24} />
      <Text style={[styles.label, { color: colors.textPrimary }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { flex: 1, alignItems: 'center', gap: 4, paddingVertical: 10 },
  label: { fontSize: 13 },
  pressed: { opacity: 0.6 },
});
