import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, PanResponder, StyleSheet, Text, View } from 'react-native';
import { useI18n } from '../i18n';
import { tick } from '../store/settings';
import { useTheme } from '../theme';
import { Icon, IconName } from './Icon';

/** Bırakılınca işlemin yapıldığı mesafe. */
const TRIGGER = 96;
/** İkon ve yazısının genişliği. */
const LABEL = 72;

/** Eşiğe kadar parmakla birebir gider, sonra ağırlaşır: işlemin hazır olduğu elde de hissedilir. */
const follow = (dx: number) => {
  const distance = Math.abs(dx);
  return Math.sign(dx) * (distance <= TRIGGER ? distance : TRIGGER + (distance - TRIGGER) * 0.3);
};

type Props = { onSwipeRight: () => void; onSwipeLeft: () => void; children: React.ReactNode };

/**
 * Sağa kaydırınca arama (yeşil), sola kaydırınca mesaj (mavi). Satır parmağı izler ve o renge boyanır.
 * Eşikte ikon büyür ve telefon hafifçe titrer; eşik geçilmeden veya geri çekilip bırakılırsa hiçbir şey yapılmaz.
 */
export function SwipeableRow({ onSwipeRight, onSwipeLeft, children }: Props) {
  const { colors } = useTheme();
  const { t } = useI18n();
  const [offset] = useState(() => new Animated.Value(0));
  // 1: bırakılınca işlem yapılır.
  const [ready] = useState(() => new Animated.Value(0));
  // Renk katmanları yalnızca kaydırırken çizilir; duran satırlar listeyi ağırlaştırmaz.
  const [swiping, setSwiping] = useState(false);
  const actions = useRef({ onSwipeRight, onSwipeLeft });
  useEffect(() => {
    actions.current = { onSwipeRight, onSwipeLeft };
  }, [onSwipeRight, onSwipeLeft]);

  const responder = useMemo(() => {
    let armed = false;
    const arm = (next: boolean) => {
      if (next === armed) {
        return;
      }
      armed = next;
      if (next) {
        tick();
      }
      Animated.spring(ready, { toValue: next ? 1 : 0, speed: 30, bounciness: 10, useNativeDriver: true }).start();
    };
    const settle = () => {
      armed = false;
      Animated.spring(offset, {
        toValue: 0,
        speed: 16,
        bounciness: 0,
        overshootClamping: true,
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) {
          ready.setValue(0);
          setSwiping(false);
        }
      });
    };
    return PanResponder.create({
      // Yalnızca belirgin yatay hareket alınır; dikey kaydırma ve dokunma listede kalır.
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 12 && Math.abs(g.dx) > Math.abs(g.dy) * 2,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        ready.setValue(0);
        setSwiping(true);
      },
      onPanResponderMove: (_, g) => {
        offset.setValue(follow(g.dx));
        arm(Math.abs(g.dx) > TRIGGER);
      },
      onPanResponderRelease: (_, g) => {
        settle();
        if (g.dx > TRIGGER) {
          actions.current.onSwipeRight();
        } else if (g.dx < -TRIGGER) {
          actions.current.onSwipeLeft();
        }
      },
      onPanResponderTerminate: settle,
    });
  }, [offset, ready]);

  const shared = { offset, ready, textColor: colors.onAccent };
  return (
    <View>
      {swiping && (
        <>
          <Underlay {...shared} side={1} color={colors.callGreen} icon="ic_call" label={t('call.call')} />
          <Underlay {...shared} side={-1} color={colors.accent} icon="ic_message" label={t('call.message')} />
        </>
      )}
      <Animated.View
        style={[swiping && styles.lifted, { transform: [{ translateX: offset }] }]}
        {...responder.panHandlers}
      >
        {children}
        {swiping && (
          <>
            <Tint side={1} offset={offset} color={colors.callGreen} />
            <Tint side={-1} offset={offset} color={colors.accent} />
          </>
        )}
      </Animated.View>
    </View>
  );
}

/** side: 1 sağa, -1 sola kaydırma. */
type LayerProps = { side: 1 | -1; offset: Animated.Value; color: string };

/** side yönünde start kadar gidince from, end kadar gidince to. */
function ramp(offset: Animated.Value, side: 1 | -1, [start, end]: [number, number], from: number, to: number) {
  return offset.interpolate({
    inputRange: side === 1 ? [start, end] : [-end, -start],
    outputRange: side === 1 ? [from, to] : [to, from],
    extrapolate: 'clamp',
  });
}

type UnderlayProps = LayerProps & { ready: Animated.Value; icon: IconName; label: string; textColor: string };

/** Satırın altından açılan renk, ikon ve işlemin adı. İkisi açılan alanın ortasında kalır. */
function Underlay({ side, offset, ready, color, icon, label, textColor }: UnderlayProps) {
  return (
    <Animated.View
      pointerEvents="none"
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.fill,
        side === 1 ? styles.left : styles.right,
        { backgroundColor: color, opacity: ramp(offset, side, [0, 1], 0, 1) },
      ]}
    >
      <Animated.View
        style={[
          styles.label,
          {
            opacity: ramp(offset, side, [TRIGGER * 0.25, TRIGGER * 0.75], 0, 1),
            transform: [
              { translateX: ramp(offset, side, [0, TRIGGER * 2], (-side * LABEL) / 2, side * (TRIGGER - LABEL / 2)) },
            ],
          },
        ]}
      >
        <Animated.View
          style={{ transform: [{ scale: ready.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1.15] }) }] }}
        >
          <Icon name={icon} color={textColor} size={24} />
        </Animated.View>
        <Text allowFontScaling={false} numberOfLines={1} style={[styles.text, { color: textColor }]}>
          {label}
        </Text>
      </Animated.View>
    </Animated.View>
  );
}

/** Kayan satırın üstüne binen hafif renk. */
function Tint({ side, offset, color }: LayerProps) {
  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.fill, { backgroundColor: color, opacity: ramp(offset, side, [0, TRIGGER], 0, 0.14) }]}
    />
  );
}

const styles = StyleSheet.create({
  fill: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, justifyContent: 'center' },
  left: { alignItems: 'flex-start' },
  right: { alignItems: 'flex-end' },
  /** Kayan satır kendi başına bir kart gibi görünür. */
  lifted: { borderRadius: 18, overflow: 'hidden' },
  label: { width: LABEL, alignItems: 'center', gap: 3 },
  text: { fontSize: 12, lineHeight: 15, fontWeight: '600' },
});
