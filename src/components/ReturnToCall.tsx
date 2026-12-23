import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { useActiveCalls } from '../hooks/UseActiveCalls';
import { useI18n } from '../i18n';
import { CallControl } from '../native/CallControl';
import { isEnding } from '../screens/incall/callState';
import { useTheme } from '../theme';
import { Icon } from './Icon';

/** Görüşme sürerken (örneğin arama eklerken) sekmelerin üstünde görünür ve görüşme ekranına döndürür. */
export function ReturnToCall() {
  const { colors } = useTheme();
  const { t } = useI18n();
  const { calls } = useActiveCalls();
  if (!calls.some(c => c.state !== 'ringing' && !isEnding(c))) {
    return null;
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('incall.return')}
      onPress={CallControl.showInCall}
      style={({ pressed }) => [styles.bar, { backgroundColor: colors.callGreen }, pressed && styles.pressed]}
    >
      <Icon name="ic_call" color={colors.onAccent} size={20} />
      <Text style={[styles.text, { color: colors.onAccent }]}>{t('incall.return')}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, minHeight: 48 },
  text: { fontSize: 16, fontWeight: '600' },
  pressed: { opacity: 0.6 },
});
