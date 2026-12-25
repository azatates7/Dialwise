import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Keyboard, PanResponder, StyleSheet, useWindowDimensions, View } from 'react-native';
import {
  createNavigatorFactory,
  ParamListBase,
  TabActionHelpers,
  TabNavigationState,
  TabRouter,
  TabRouterOptions,
  TypedNavigator,
  useNavigationBuilder,
} from '@react-navigation/native';
import {
  BottomTabBar,
  BottomTabNavigationEventMap,
  BottomTabNavigationOptions,
  BottomTabNavigatorProps,
  BottomTabTypeBag,
} from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** Bırakınca geçiş için ekranın bu kadarı çekilmeli; hızlı bir fiske için kısa yol da yeter. */
const PULL = 0.25;
const FLICK_SPEED = 0.3;
const FLICK_DISTANCE = 20;
/** O yönde sekme yoksa ekran yalnızca bu oranda esner. */
const STRETCH = 0.15;
/** Açılış bitince komşu sekmeler hazırlanır; ilk kaydırma boş ekran göstermez. */
const PRELOAD_MS = 1200;

/** Sekmeler arasındaki yer: 0 ilk, 1 ikinci… Kaydırırken aradaki değerleri alır. */
const TabPosition = createContext<Animated.Value | null>(null);

/** Sekmenin ne kadar seçili olduğu (0–1). Alt menü parmakla birlikte değişir. */
export function useTabProgress(index: number) {
  const position = useContext(TabPosition);
  return useMemo(
    () =>
      position?.interpolate({
        inputRange: [index - 1, index, index + 1],
        outputRange: [0, 1, 0],
        extrapolate: 'clamp',
      }),
    [position, index],
  );
}

type Props = Pick<BottomTabNavigatorProps, 'children' | 'screenOptions'> & {
  /** Alt menünün hemen üstündeki şerit. */
  banner?: React.ReactNode;
};

/**
 * Alt menülü sekmeler. Ekranlar yan yana durur: kaydırınca komşu ekran parmakla birlikte gelir.
 * Kendi kaydırma hareketi olan satırlar (ara / mesaj) hareketi daha erken alır; orada sekme değişmez.
 */
function PagerTabNavigator({ children, screenOptions, banner }: Props) {
  const { state, descriptors, navigation, render } = useNavigationBuilder<
    TabNavigationState<ParamListBase>,
    TabRouterOptions,
    TabActionHelpers<ParamListBase>,
    BottomTabNavigationOptions,
    BottomTabNavigationEventMap
  >(TabRouter, { children, screenOptions });
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { index, routes } = state;
  const last = routes.length - 1;

  const [position] = useState(() => new Animated.Value(index));
  const live = useRef(index);
  // Bırakılırkenki hız (sekme/sn): animasyon parmağın hızından devam eder.
  const speed = useRef(0);

  // Çizilen sekmeler [ilk, son]; atlanan ekran boş görünmesin diye aradakiler de çizilir.
  const [range, setRange] = useState([index, index]);
  if (index < range[0] || index > range[1]) {
    setRange([Math.min(range[0], index), Math.max(range[1], index)]);
  }
  useEffect(() => {
    const timer = setTimeout(() => setRange([0, last]), PRELOAD_MS);
    return () => clearTimeout(timer);
  }, [last]);

  useEffect(() => {
    const id = position.addListener(({ value }) => {
      live.current = value;
    });
    return () => position.removeListener(id);
  }, [position]);

  const settle = useMemo(
    () => (to: number) => {
      Animated.spring(position, {
        toValue: to,
        velocity: speed.current,
        stiffness: 260,
        damping: 32,
        mass: 1,
        overshootClamping: true,
        restDisplacementThreshold: 0.001,
        restSpeedThreshold: 0.01,
        useNativeDriver: true,
      }).start();
      speed.current = 0;
    },
    [position],
  );
  useEffect(() => settle(index), [index, settle]);

  const responder = useMemo(() => {
    let start = index;
    return PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 16 && Math.abs(g.dx) > Math.abs(g.dy) * 2,
      onPanResponderGrant: () => {
        // Geçiş sürerken tutulursa ekran olduğu yerden devam eder.
        position.stopAnimation();
        start = live.current;
        Keyboard.dismiss();
        setRange(([from, to]) => [Math.max(0, Math.min(from, index - 1)), Math.min(last, Math.max(to, index + 1))]);
      },
      onPanResponderMove: (_, g) => {
        const target = start - g.dx / width;
        const edge = Math.max(0, Math.min(last, target));
        position.setValue(edge + (target - edge) * STRETCH);
      },
      onPanResponderRelease: (_, g) => {
        const step = g.dx < 0 ? 1 : -1;
        const flick = Math.abs(g.vx) > FLICK_SPEED && Math.abs(g.dx) > FLICK_DISTANCE && g.vx * g.dx > 0;
        const next = routes[index + step];
        if (next && (flick || Math.abs(g.dx) > width * PULL)) {
          speed.current = (-g.vx * 1000) / width;
          navigation.navigate(next.name);
        } else {
          settle(index);
        }
      },
      onPanResponderTerminate: () => settle(index),
    });
  }, [position, settle, width, index, last, routes, navigation]);

  const shifts = useMemo(
    () =>
      Array.from({ length: last + 1 }, (_, i) =>
        position.interpolate({ inputRange: [i - 1, i + 1], outputRange: [width, -width] }),
      ),
    [position, last, width],
  );

  return render(
    <TabPosition.Provider value={position}>
      <View style={styles.fill} {...responder.panHandlers}>
        <View style={styles.pages}>
          {routes.map((route, i) =>
            i >= range[0] && i <= range[1] ? (
              <Animated.View
                key={route.key}
                pointerEvents={i === index ? 'auto' : 'none'}
                importantForAccessibility={i === index ? 'auto' : 'no-hide-descendants'}
                style={[StyleSheet.absoluteFill, { transform: [{ translateX: shifts[i] }] }]}
              >
                {descriptors[route.key].render()}
              </Animated.View>
            ) : null,
          )}
        </View>
        {banner}
        <BottomTabBar state={state} descriptors={descriptors} navigation={navigation} insets={insets} />
      </View>
    </TabPosition.Provider>,
  );
}

type TypeBag<ParamList extends ParamListBase> = Omit<BottomTabTypeBag<ParamList>, 'Navigator'> & {
  Navigator: typeof PagerTabNavigator;
};

export function createPagerTabNavigator<ParamList extends ParamListBase>() {
  return createNavigatorFactory(PagerTabNavigator)() as TypedNavigator<TypeBag<ParamList>>;
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  pages: { flex: 1, overflow: 'hidden' },
});
