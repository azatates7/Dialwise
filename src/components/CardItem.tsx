import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { useTheme } from '../theme';

type Props = {
  /** Kartın ilk / son satırı: köşeler yuvarlanır. */
  first: boolean;
  last: boolean;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
};

/** Listede yuvarlak köşeli bir kartın satırı. Satırlar ayrı ayrı çizildiği için kart parça parça oluşur. */
export function CardItem({ first, last, style, children }: Props) {
  const { colors } = useTheme();
  return (
    <View style={[styles.item, { backgroundColor: colors.surface }, first && styles.first, last && styles.last, style]}>
      {children}
    </View>
  );
}

const RADIUS = 24;
const styles = StyleSheet.create({
  item: { marginHorizontal: 12, overflow: 'hidden' },
  first: { borderTopLeftRadius: RADIUS, borderTopRightRadius: RADIUS },
  last: { borderBottomLeftRadius: RADIUS, borderBottomRightRadius: RADIUS },
});
