import React from 'react';
import { Animated, Image, StyleSheet, Text } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { SwipeableRow } from '../src/components/SwipeableRow';
import { formatTime, resetDateFormats } from '../src/i18n/format';
import NativeAppSettings from '../src/specs/NativeAppSettings';
import { createActiveLetter } from '../src/screens/contacts/activeLetter';

let tree: ReactTestRenderer.ReactTestRenderer;
afterEach(async () => act(async () => tree?.unmount()));

const touch = (x: number, time: number) => ({
  nativeEvent: { touches: [], changedTouches: [] },
  touchHistory: {
    numberActiveTouches: 1,
    indexOfSingleActiveTouch: 0,
    mostRecentTimeStamp: time,
    touchBank: [
      {
        touchActive: true,
        startPageX: 0,
        startPageY: 0,
        startTimeStamp: 1,
        currentPageX: x,
        currentPageY: 0,
        currentTimeStamp: time,
        previousPageX: 0,
        previousPageY: 0,
        previousTimeStamp: 1,
      },
    ],
  },
});
const area = () => tree.root.find(n => typeof n.type === 'string' && n.props.onMoveShouldSetResponder);
const drag = (x: number) =>
  act(async () => {
    area().props.onResponderGrant(touch(0, 10));
    area().props.onResponderMove(touch(x, 20));
  });
const release = (x: number) => act(async () => area().props.onResponderRelease(touch(x, 30)));
const position = () => {
  const { transform } = StyleSheet.flatten(area().props.style) as { transform: { translateX: number }[] };
  return transform[0].translateX;
};
const icons = () => tree.root.findAllByType(Image).map(n => (n.props.source as { uri: string }).uri);

describe('SwipeableRow', () => {
  const right = jest.fn();
  const left = jest.fn();
  beforeEach(async () => {
    jest.clearAllMocks();
    // Jest'te yerel animasyon çalışmaz: geri dönüş hemen bitmiş sayılır.
    jest.spyOn(Animated, 'spring').mockImplementation(
      (value, config) =>
        ({
          start: (done?: (result: { finished: boolean }) => void) => {
            (value as Animated.Value).setValue(config.toValue as number);
            done?.({ finished: true });
          },
        } as Animated.CompositeAnimation),
    );
    await act(async () => {
      tree = ReactTestRenderer.create(
        <SwipeableRow onSwipeRight={right} onSwipeLeft={left}>
          <Text>Ali</Text>
        </SwipeableRow>,
      );
    });
  });

  afterEach(() => jest.mocked(Animated.spring).mockRestore());

  it('duran satırda renk katmanı çizilmez, kaydırırken çizilir', async () => {
    expect(icons()).toEqual([]);
    await drag(40);
    expect(icons()).toEqual(['ic_call', 'ic_message']);
    await release(40);
    expect(icons()).toEqual([]);
  });

  it('satır eşiğe kadar parmakla birebir gider, sonra ağırlaşır', async () => {
    await drag(-50);
    expect(position()).toBe(-50);
    await act(async () => area().props.onResponderMove(touch(-196, 25)));
    expect(position()).toBeLessThan(-96);
    expect(position()).toBeGreaterThan(-196);
    await release(-196);
    expect(left).toHaveBeenCalledTimes(1);
    expect(right).not.toHaveBeenCalled();
  });

  it('eşikten önce bırakılırsa arama yapılmaz, satır yerine döner', async () => {
    await drag(90);
    await release(90);
    expect(right).not.toHaveBeenCalled();
    expect(position()).toBe(0);
  });

  it('eşik geçilince bir kez titrer; geri çekilip bırakılırsa arama yapılmaz', async () => {
    await drag(90);
    expect(NativeAppSettings.tick).not.toHaveBeenCalled();
    // Sonraki değerler bir öncekine eklenir: 120, 130, 40.
    await act(async () => area().props.onResponderMove(touch(30, 25)));
    await act(async () => area().props.onResponderMove(touch(10, 27)));
    expect(NativeAppSettings.tick).toHaveBeenCalledTimes(1);
    await act(async () => area().props.onResponderMove(touch(-90, 29)));
    expect(position()).toBe(40);
    await release(40);
    expect(right).not.toHaveBeenCalled();
  });
});

it('etkin harf yalnızca değişince haber verir', () => {
  const store = createActiveLetter();
  const listener = jest.fn();
  const stop = store.subscribe(listener);
  ['A', 'A', 'B'].forEach(store.set);
  expect(listener).toHaveBeenCalledTimes(2);
  stop();
  store.set('C');
  expect(listener).toHaveBeenCalledTimes(2);
});

it('saat biçimlendirici satır başına yeniden kurulmaz', () => {
  resetDateFormats();
  const create = jest.spyOn(Intl, 'DateTimeFormat');
  const date = new Date(2026, 0, 5, 9, 7);
  expect(formatTime(date, 'tr')).toBe('09:07');
  expect(create).not.toHaveBeenCalled();
  formatTime(date, 'en');
  formatTime(date, 'en');
  expect(create).toHaveBeenCalledTimes(1);
  create.mockRestore();
});
