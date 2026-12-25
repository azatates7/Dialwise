import React from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { useTabProgress } from '../app/pagerTabs';
import { useTheme } from '../theme';
import { Icon, IconName } from './Icon';

type Props = {
  icon: IconName;
  /** Sekmenin sırası. */
  index: number;
  focused: boolean;
  count?: number;
};

/** Alt menü ikonu: seçiliyken açık mavi zeminde; varsa sağ üstte sayı. Zemin, sekme kaydırılırken parmakla değişir. */
export function TabIcon({ icon, index, focused, count = 0 }: Props) {
  const { colors } = useTheme();
  const progress = useTabProgress(index);
  return (
    <View style={styles.pill}>
      {progress && (
        <Animated.View
          style={[
            styles.pill,
            styles.background,
            {
              backgroundColor: colors.accentSoft,
              opacity: progress,
              transform: [{ scaleX: progress.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] }) }],
            },
          ]}
        />
      )}
      <Icon name={icon} color={focused ? colors.accent : colors.textSecondary} size={24} />
      {count > 0 && (
        <View style={[styles.badge, { backgroundColor: colors.callRed }]}>
          <Text allowFontScaling={false} style={[styles.count, { color: colors.onAccent }]}>
            {count > 99 ? '99+' : count}
          </Text>
        </View>
      )}
    </View>
  );
}

export const TAB_ICON = { width: 60, height: 32 };

const styles = StyleSheet.create({
  pill: { ...TAB_ICON, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  background: { position: 'absolute' },
  badge: {
    position: 'absolute',
    top: -3,
    left: 34,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  count: { fontSize: 11, lineHeight: 14, fontWeight: '700' },
});
