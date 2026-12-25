import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, PanResponder, StyleSheet, Text, View } from 'react-native';
import { Icon, IconName } from '../../components/Icon';
import { useI18n } from '../../i18n';
import { tick } from '../../store/settings';
import { incomingColors } from '../../theme/colors';

const SIZE = 72;
/** Bırakılınca işlemin yapıldığı mesafe; büyüyen halkanın yarıçapı da budur. */
const TRIGGER = 80;
/** Bundan az kayma dokunma sayılır. */
const TAP = 10;

type Props = { onAnswer: () => void; onDecline: () => void };

/**
 * Cevapla ve reddet: düğmeden herhangi bir yöne hafifçe kaydırılıp bırakılır, dokunmak yetmez.
 * Böylece telefon cepteyken veya eldeyken arama yanlışlıkla açılıp kapanmaz.
 */
export function SwipeToAnswer({ onAnswer, onDecline }: Props) {
  const { t } = useI18n();
  // Büyüyen halkanın altında yazı kalmasın.
  const [swiping, setSwiping] = useState(false);
  return (
    <View style={styles.container}>
      <Text style={[styles.hint, swiping && styles.hidden]}>{t('incall.swipeHint')}</Text>
      <View style={styles.buttons}>
        <SwipeButton
          icon="ic_call"
          color={incomingColors.answer}
          label={t('incall.answer')}
          onSwiping={setSwiping}
          onSwipe={onAnswer}
        />
        <SwipeButton
          icon="ic_call_end"
          color={incomingColors.decline}
          label={t('incall.decline')}
          onSwiping={setSwiping}
          onSwipe={onDecline}
        />
      </View>
    </View>
  );
}

type SwipeButtonProps = {
  icon: IconName;
  color: string;
  label: string;
  /** Kaydırma başladı veya bitti. */
  onSwiping: (swiping: boolean) => void;
  onSwipe: () => void;
};

/** Halka parmakla büyür. Eşikte düğme renklenir ve telefon hafifçe titrer; geri çekilip bırakılırsa bir şey olmaz. */
function SwipeButton({ icon, color, label, onSwiping, onSwipe }: SwipeButtonProps) {
  // 0: duruyor, 1: eşikte.
  const [progress] = useState(() => new Animated.Value(0));
  const [armed, setArmed] = useState(false);
  const action = useRef(onSwipe);
  useEffect(() => {
    action.current = onSwipe;
  }, [onSwipe]);

  const responder = useMemo(() => {
    let ready = false;
    const arm = (next: boolean) => {
      if (next !== ready) {
        ready = next;
        setArmed(next);
        if (next) {
          tick();
        }
      }
    };
    const reset = () => {
      arm(false);
      onSwiping(false);
      Animated.timing(progress, { toValue: 0, duration: 180, useNativeDriver: true }).start();
    };
    // Yalnızca dokunulursa halka bir kez açılıp kapanır: kaydırmak gerektiği görülür.
    const showHow = () =>
      Animated.sequence([
        Animated.timing(progress, { toValue: 0.45, duration: 220, useNativeDriver: true }),
        Animated.timing(progress, { toValue: 0, duration: 320, useNativeDriver: true }),
      ]).start();

    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => progress.stopAnimation(),
      onPanResponderMove: (_, g) => {
        const distance = Math.hypot(g.dx, g.dy);
        progress.setValue(Math.min(1, distance / TRIGGER));
        if (distance >= TAP) {
          onSwiping(true);
        }
        arm(distance >= TRIGGER);
      },
      onPanResponderRelease: (_, g) => {
        const distance = Math.hypot(g.dx, g.dy);
        if (distance >= TRIGGER) {
          action.current();
        }
        reset();
        if (distance < TAP) {
          showHow();
        }
      },
      onPanResponderTerminate: reset,
    });
  }, [progress, onSwiping]);

  const scale = progress.interpolate({ inputRange: [0, 1], outputRange: [1, (TRIGGER * 2) / SIZE] });
  return (
    <View style={styles.item}>
      <View
        accessible
        accessibilityRole="button"
        accessibilityLabel={label}
        // Ekran okuyucuda kaydırma başka işe yarar: orada çift dokunmak yeterlidir.
        accessibilityActions={[{ name: 'activate' }]}
        onAccessibilityAction={() => onSwipe()}
        hitSlop={12}
        style={styles.button}
        {...responder.panHandlers}
      >
        <Animated.View
          style={[styles.ring, armed && { backgroundColor: color, borderColor: color }, { transform: [{ scale }] }]}
        />
        <View style={[styles.button, { backgroundColor: armed ? color : incomingColors.button }]}>
          <Icon name={icon} color={armed ? incomingColors.button : color} size={34} />
        </View>
      </View>
      <Text style={styles.label} importantForAccessibility="no">
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 20 },
  hint: { fontSize: 15, textAlign: 'center', color: incomingColors.text },
  hidden: { opacity: 0 },
  buttons: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 32 },
  item: { width: SIZE, alignItems: 'center', gap: 10 },
  button: { width: SIZE, height: SIZE, borderRadius: SIZE / 2, alignItems: 'center', justifyContent: 'center' },
  ring: {
    position: 'absolute',
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    borderWidth: 1,
    borderColor: incomingColors.text,
    backgroundColor: incomingColors.pill,
  },
  label: { fontSize: 14, fontWeight: '600', color: incomingColors.text },
});
