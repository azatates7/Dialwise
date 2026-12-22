import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../theme';

/** Boş liste, eksik izin veya hata durumunda ortada gösterilen metin ve varsa tek işlem. */
export function Notice({ text, action, onAction }: { text: string; action?: string; onAction?: () => void }) {
  const { colors } = useTheme();
  return (
    <View style={styles.container}>
      <Text style={[styles.text, { color: colors.textSecondary }]}>{text}</Text>
      {action && (
        <Pressable accessibilityRole="button" accessibilityLabel={action} onPress={onAction} style={styles.button}>
          <Text style={[styles.buttonText, { color: colors.accent }]}>{action}</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 8 },
  text: { fontSize: 16, lineHeight: 22, textAlign: 'center' },
  button: { paddingVertical: 12, paddingHorizontal: 20 },
  buttonText: { fontSize: 16, fontWeight: '600' },
});
