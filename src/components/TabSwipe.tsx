import React, { useMemo } from 'react';
import { PanResponder, StyleProp, View, ViewStyle } from 'react-native';

const DISTANCE = 60;

type Props = {
  /** 1: sonraki sekme, -1: önceki. */
  onSwipe: (step: 1 | -1) => void;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
};

/**
 * Yatay kaydırınca komşu sekmeye geçer. Kendi kaydırma hareketi olan satırlar (ara / mesaj)
 * hareketi daha erken alır; orada sekme değişmez.
 */
export function TabSwipe({ onSwipe, style, children }: Props) {
  const responder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 24 && Math.abs(g.dx) > Math.abs(g.dy) * 2,
        onPanResponderRelease: (_, g) => {
          if (Math.abs(g.dx) > DISTANCE) {
            onSwipe(g.dx < 0 ? 1 : -1);
          }
        },
      }),
    [onSwipe],
  );
  return (
    <View style={style} {...responder.panHandlers}>
      {children}
    </View>
  );
}
