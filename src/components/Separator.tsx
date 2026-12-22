import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../theme';

/** Liste satırları arasındaki çizgi; ikon hizasından sonra başlar. */
export function Separator() {
  const { colors } = useTheme();
  return (
    <View style={{ backgroundColor: colors.surface }}>
      <View style={[styles.separator, { backgroundColor: colors.divider }]} />
    </View>
  );
}

const styles = StyleSheet.create({ separator: { height: StyleSheet.hairlineWidth, marginLeft: 54 } });
