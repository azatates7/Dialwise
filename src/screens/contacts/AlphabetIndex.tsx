import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, PanResponder, StyleSheet, Text, View } from 'react-native';
import { tick } from '../../store/settings';
import { useTheme } from '../../theme';
import { ActiveLetter, useActiveLetter } from './activeLetter';
import { indexCells } from './contactList';

type Props = { letters: readonly string[]; onSelect: (position: number) => void; active: ActiveLetter };

/**
 * Sağ kenardaki hızlı kaydırma indeksi. Dokununca veya parmak kaydırılınca harfe gider;
 * parmak indeksteyken harf, elin kapatmadığı yerde büyük bir balonda görünür.
 * Liste kayarken geçilen harf, noktanın yerinde olsa bile yazılır ve kısaca parlar.
 */
export function AlphabetIndex({ letters, onSelect, active: store }: Props) {
  const active = useActiveLetter(store);
  const { colors } = useTheme();
  const cells = useMemo(() => indexCells(letters), [letters]);
  const height = useRef(1);
  /** Parmağın üstündeki harfin sırası; dokunulmuyorsa null. */
  const [touched, setTouched] = useState<number | null>(null);
  const [glow] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (active === null) {
      return undefined;
    }
    glow.setValue(1);
    const fade = Animated.timing(glow, { toValue: 0, duration: 900, useNativeDriver: true });
    fade.start();
    return () => fade.stop();
  }, [active, glow]);

  const responder = useMemo(() => {
    let startY = 0;
    let last = -1;
    const select = (y: number) => {
      const position = Math.max(0, Math.min(letters.length - 1, Math.floor((y / height.current) * letters.length)));
      if (position !== last) {
        last = position;
        setTouched(position);
        tick();
        onSelect(position);
      }
    };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: event => {
        last = -1;
        startY = event.nativeEvent.locationY;
        select(startY);
      },
      onPanResponderMove: (_, g) => select(startY + g.dy),
      onPanResponderRelease: () => setTouched(null),
      onPanResponderTerminate: () => setTouched(null),
    });
  }, [letters, onSelect]);

  return (
    <View
      // Ekran okuyucu için arama alanı var; harf harf okunması liste gezinmesini zorlaştırır.
      importantForAccessibility="no-hide-descendants"
      onLayout={event => {
        height.current = Math.max(1, event.nativeEvent.layout.height);
      }}
      style={styles.index}
      {...responder.panHandlers}
    >
      {cells.map(cell => {
        const current = active !== null && cell.includes(active);
        return (
          <View key={cell[0]} pointerEvents="none" style={[styles.cell, { flex: cell.length }]}>
            {current && (
              <Animated.View
                style={[
                  styles.glow,
                  {
                    backgroundColor: colors.accent,
                    opacity: glow.interpolate({ inputRange: [0, 1], outputRange: [0, 0.35] }),
                    transform: [{ scale: glow.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1.2] }) }],
                  },
                ]}
              />
            )}
            <Text
              allowFontScaling={false}
              style={[styles.letter, { color: current ? colors.accent : colors.textSecondary }]}
            >
              {current ? active : cell.length > 1 ? '•' : cell[0]}
            </Text>
          </View>
        );
      })}
      {touched !== null && (
        <View
          pointerEvents="none"
          style={[
            styles.bubble,
            {
              backgroundColor: colors.accent,
              top: Math.max(0, ((touched + 0.5) / letters.length) * height.current - BUBBLE / 2),
            },
          ]}
        >
          <Text allowFontScaling={false} style={[styles.bubbleLetter, { color: colors.onAccent }]}>
            {letters[touched]}
          </Text>
        </View>
      )}
    </View>
  );
}

const BUBBLE = 60;
const styles = StyleSheet.create({
  bubble: {
    position: 'absolute',
    right: 44,
    width: BUBBLE,
    height: BUBBLE,
    borderRadius: BUBBLE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bubbleLetter: { fontSize: 28, lineHeight: 34, fontWeight: '700' },
  index: { position: 'absolute', right: 0, top: 4, bottom: 4, width: 28 },
  cell: { alignItems: 'center', justifyContent: 'center' },
  glow: { position: 'absolute', width: 24, height: 24, borderRadius: 12 },
  letter: { fontSize: 11, lineHeight: 13, fontWeight: '600' },
});
