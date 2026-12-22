import React, { useMemo, useRef } from 'react';
import { PanResponder, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../theme';

type Props = { letters: readonly string[]; onSelect: (position: number) => void };

/** Sağ kenardaki hızlı kaydırma indeksi. Dokununca veya parmak kaydırılınca harfe gider. */
export function AlphabetIndex({ letters, onSelect }: Props) {
  const { colors } = useTheme();
  const height = useRef(1);

  const responder = useMemo(() => {
    let startY = 0;
    let last = -1;
    const select = (y: number) => {
      const position = Math.max(0, Math.min(letters.length - 1, Math.floor((y / height.current) * letters.length)));
      if (position !== last) {
        last = position;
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
      {...responder.panHandlers}>
      {letters.map(letter => (
        <View key={letter} pointerEvents="none" style={styles.cell}>
          <Text allowFontScaling={false} style={[styles.letter, { color: colors.textSecondary }]}>
            {letter}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  index: { position: 'absolute', right: 0, top: 4, bottom: 4, width: 28 },
  cell: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  letter: { fontSize: 11, lineHeight: 13, fontWeight: '600' },
});
