import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { useTheme } from '../theme';
import { Icon, IconName } from './Icon';

type RoundButtonProps = {
  icon: IconName;
  color: string;
  iconColor?: string;
  label: string;
  disabled?: boolean;
  onPress: () => void;
};

/** Görüşme ekranının büyük yuvarlak düğmesi: cevapla, reddet, kapat. */
export function RoundButton({ icon, color, iconColor, label, disabled, onPress }: RoundButtonProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.round,
        { backgroundColor: color },
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      <Icon name={icon} color={iconColor ?? colors.onAccent} size={34} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  round: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.6 },
  disabled: { opacity: 0.35 },
});
