import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CallControl } from '../../native/CallControl';
import { useTheme } from '../../theme';

const ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['*', '0', '#'],
];

/** Görüşme sırasındaki tuş takımı. Ton, tuş basılı kaldığı sürece çalar. */
export function DtmfPad({ callId, onDigit }: { callId: string; onDigit: (digit: string) => void }) {
  const { colors } = useTheme();
  return (
    <View style={styles.pad}>
      {ROWS.map(row => (
        <View key={row[0]} style={styles.row}>
          {row.map(digit => (
            <Pressable
              key={digit}
              accessibilityRole="button"
              accessibilityLabel={digit}
              onPressIn={() => {
                CallControl.playDtmf(callId, digit);
                onDigit(digit);
              }}
              onPressOut={() => CallControl.stopDtmf(callId)}
              style={({ pressed }) => [styles.key, pressed && { backgroundColor: colors.surfaceVariant }]}
            >
              <Text style={[styles.digit, { color: colors.textPrimary }]}>{digit}</Text>
            </Pressable>
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  pad: { gap: 4 },
  row: { flexDirection: 'row', justifyContent: 'space-around' },
  key: { width: 72, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center' },
  digit: { fontSize: 32 },
});
