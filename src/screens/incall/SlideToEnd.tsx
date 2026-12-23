import React, { useMemo, useState } from 'react';
import { Animated, PanResponder, StyleSheet, View } from 'react-native';
import { Icon } from '../../components/Icon';
import { useI18n } from '../../i18n';
import { useTheme } from '../../theme';

const KNOB = 60;
const PADDING = 6;
/** Yolun bu kadarı geçilmeden bırakılırsa görüşme sürer. */
const THRESHOLD = 0.8;

type Props = { disabled: boolean; /** Sabit olmalı: değişirse süren kaydırma yarıda kalır. */ onEnd: () => void };

/** Yanlışlıkla kapatmayı önlemek için görüşme dokunarak değil kaydırarak biter. */
export function SlideToEnd({ disabled, onEnd }: Props) {
  const { colors } = useTheme();
  const { t } = useI18n();
  const [offset] = useState(() => new Animated.Value(0));
  const [travel, setTravel] = useState(0);

  const responder = useMemo(() => {
    const settle = () => Animated.spring(offset, { toValue: 0, bounciness: 0, useNativeDriver: true }).start();
    return PanResponder.create({
      onStartShouldSetPanResponder: () => !disabled && travel > 0,
      onPanResponderTerminationRequest: () => false,
      onPanResponderMove: (_, g) => offset.setValue(Math.max(0, Math.min(travel, g.dx))),
      onPanResponderRelease: (_, g) => {
        settle();
        if (g.dx >= travel * THRESHOLD) {
          onEnd();
        }
      },
      onPanResponderTerminate: settle,
    });
  }, [disabled, offset, onEnd, travel]);

  const textOpacity = offset.interpolate({
    inputRange: [0, Math.max(1, travel / 2)],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  });

  return (
    // Ekran okuyucuda kaydırma yapılamaz; orada çift dokunma görüşmeyi bitirir.
    <View
      accessible
      accessibilityRole="button"
      accessibilityLabel={t('incall.end')}
      accessibilityState={{ disabled }}
      accessibilityActions={[{ name: 'activate' }]}
      onAccessibilityAction={() => !disabled && onEnd()}
      onLayout={e => setTravel(Math.max(0, e.nativeEvent.layout.width - KNOB - PADDING * 2))}
      style={[styles.track, { backgroundColor: colors.surface }, disabled && styles.disabled]}
    >
      <Animated.Text style={[styles.text, { color: colors.textSecondary, opacity: textOpacity }]} numberOfLines={1}>
        {t('incall.slideToEnd')}
      </Animated.Text>
      <Animated.View
        testID="slide-knob"
        style={[styles.knob, { backgroundColor: colors.callRed, transform: [{ translateX: offset }] }]}
        {...responder.panHandlers}
      >
        <Icon name="ic_call_end" color={colors.onAccent} size={32} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  track: { height: KNOB + PADDING * 2, borderRadius: KNOB / 2 + PADDING, justifyContent: 'center' },
  text: { fontSize: 17, textAlign: 'center', paddingLeft: KNOB + PADDING * 2, paddingRight: 20 },
  knob: {
    position: 'absolute',
    left: PADDING,
    width: KNOB,
    height: KNOB,
    borderRadius: KNOB / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: { opacity: 0.35 },
});
