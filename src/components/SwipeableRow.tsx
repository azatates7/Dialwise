import React, { useMemo, useState } from 'react';
import { Animated, PanResponder, StyleSheet, View } from 'react-native';
import { useTheme } from '../theme';
import { Icon } from './Icon';

const TRIGGER = 96;
const MAX = 130;

type Props = { onSwipeRight: () => void; onSwipeLeft: () => void; children: React.ReactNode };

/** Sağa kaydırınca arama, sola kaydırınca mesaj. Eşik geçilmeden bırakılırsa hiçbir şey yapılmaz. */
export function SwipeableRow({ onSwipeRight, onSwipeLeft, children }: Props) {
  const { colors } = useTheme();
  const [offset] = useState(() => new Animated.Value(0));

  const responder = useMemo(() => {
    const settle = () => Animated.spring(offset, { toValue: 0, bounciness: 0, useNativeDriver: true }).start();
    return PanResponder.create({
      // Yalnızca belirgin yatay hareket alınır; dikey kaydırma ve dokunma listede kalır.
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 14 && Math.abs(g.dx) > Math.abs(g.dy) * 2,
      onPanResponderTerminationRequest: () => false,
      onPanResponderMove: (_, g) => offset.setValue(Math.max(-MAX, Math.min(MAX, g.dx))),
      onPanResponderRelease: (_, g) => {
        settle();
        if (g.dx > TRIGGER) {
          onSwipeRight();
        } else if (g.dx < -TRIGGER) {
          onSwipeLeft();
        }
      },
      onPanResponderTerminate: settle,
    });
  }, [offset, onSwipeLeft, onSwipeRight]);

  const visibleWhen = (range: [number, number], values: [number, number]) =>
    offset.interpolate({ inputRange: range, outputRange: values, extrapolate: 'clamp' });

  return (
    <View>
      <Animated.View
        style={[styles.action, styles.left, { backgroundColor: colors.callGreen, opacity: visibleWhen([0, 1], [0, 1]) }]}>
        <Icon name="ic_call" color={colors.onAccent} />
      </Animated.View>
      <Animated.View
        style={[styles.action, styles.right, { backgroundColor: colors.accent, opacity: visibleWhen([-1, 0], [1, 0]) }]}>
        <Icon name="ic_message" color={colors.onAccent} />
      </Animated.View>
      <Animated.View style={{ transform: [{ translateX: offset }] }} {...responder.panHandlers}>
        {children}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  action: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, justifyContent: 'center', paddingHorizontal: 28 },
  left: { alignItems: 'flex-start' },
  right: { alignItems: 'flex-end' },
});
