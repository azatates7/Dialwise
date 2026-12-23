import React from 'react';
import { Linking, PermissionsAndroid, StyleSheet, Text, TextInput } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';
import App from '../App';
import NativeAppSettings from '../src/specs/NativeAppSettings';
import NativeCallControl from '../src/specs/NativeCallControl';
import NativeContacts from '../src/specs/NativeContacts';
import NativeDialerRole from '../src/specs/NativeDialerRole';
import { getSettings, updateSettings } from '../src/store/settings';

const control = jest.mocked(NativeCallControl);
const contacts = jest.mocked(NativeContacts);
const role = jest.mocked(NativeDialerRole);

let tree: ReactTestRenderer.ReactTestRenderer;

const render = async () => {
  await act(async () => {
    tree = ReactTestRenderer.create(<App />);
  });
};
const press = (label: string, event = 'onPress') =>
  act(async () => {
    const found = tree.root.findAll(n => n.props.accessibilityLabel === label && typeof n.props[event] === 'function');
    found[0].props[event]();
  });
const texts = () => tree.root.findAllByType(Text).map(n => n.props.children);
const typed = () => tree.root.findByType(TextInput).props.value;
const dial = async (digits: string) => {
  for (const d of digits) {
    await press(d);
  }
};

beforeEach(() => {
  jest.clearAllMocks();
  role.isDefaultDialer.mockReturnValue(true);
  jest.spyOn(PermissionsAndroid, 'check').mockResolvedValue(true);
  jest.spyOn(PermissionsAndroid, 'request').mockResolvedValue('granted');
  jest.spyOn(PermissionsAndroid, 'requestMultiple').mockResolvedValue({} as never);
  jest.spyOn(Linking, 'getInitialURL').mockResolvedValue(null);
  control.getPhoneAccounts.mockResolvedValue([]);
  control.isEmergencyNumber.mockReturnValue(false);
  updateSettings({ defaultSim: null, keypadTones: true });
});
afterEach(async () => act(async () => tree.unmount()));

it('varsayılan uygulama değilken onboarding gösterir', async () => {
  role.isDefaultDialer.mockReturnValue(false);
  await render();
  expect(texts()).toContain('Set as your phone app');
});

it('görüşme sürerken "Görüşmeye dön" görünür; tel: bağlantısı açık ekranı kapatıp tuş takımına döner', async () => {
  control.getActiveCalls.mockReturnValue([
    {
      id: 'call-1',
      number: '+905550000000',
      name: 'Ali',
      state: 'active',
      direction: 'outgoing',
      connectTime: Date.now(),
      canHold: true,
      canText: false,
      canMerge: false,
      conference: false,
      parentId: '',
    },
  ]);
  const listen = jest.spyOn(Linking, 'addEventListener');
  await render();
  await press('Return to call');
  expect(control.showInCall).toHaveBeenCalledTimes(1);
  await press('More options');
  await press('Settings');
  expect(texts()).toContain('Speed dial');
  const open = listen.mock.calls.find(([type]) => type === 'url')?.[1];
  await act(async () => {
    open?.({ url: 'tel:' });
  });
  expect(texts()).not.toContain('Speed dial');
  expect(tree.root.findAllByType(TextInput)).toHaveLength(1);
  control.getActiveCalls.mockReturnValue([]);
});

it('görüşme yokken "Görüşmeye dön" görünmez', async () => {
  await render();
  expect(texts()).not.toContain('Return to call');
});

describe('Tuş takımı', () => {
  it('numara yazılır, silinir ve aranır', async () => {
    await render();
    await dial('5551');
    await press('Delete');
    expect(typed()).toBe('555');
    await press('Call');
    expect(control.placeCall).toHaveBeenCalledWith('555', null);
    await press('Delete', 'onLongPress');
    expect(typed()).toBe('');
  });

  it('0 basılı tutulunca + yazar', async () => {
    await render();
    await press('0', 'onLongPress');
    await dial('90');
    expect(typed()).toBe('+90');
  });

  it('dokunma sesi ayardan kapatılır', async () => {
    await render();
    await press('5', 'onPressIn');
    expect(control.playKeyTone).toHaveBeenCalledWith('5');
    control.playKeyTone.mockClear();
    await act(async () => updateSettings({ keypadTones: false }));
    await press('5', 'onPressIn');
    expect(control.playKeyTone).not.toHaveBeenCalled();
  });

  it('T9 önerisi numarayı doldurur', async () => {
    contacts.list.mockResolvedValueOnce([{ id: 1, name: 'Çağrı', starred: false, photo: '' }]);
    contacts.listPhones.mockResolvedValueOnce([{ contactId: 1, number: '0555 000 00 01' }]);
    await render();
    await dial('224');
    await press('Çağrı, 0555 000 00 01');
    expect(typed()).toBe('05550000001');
    // Kayıtlı numara için "Kişilere ekle" çıkmaz.
    expect(texts()).not.toContain('Add to contacts');
  });

  it('tel: bağlantısı numarayı doldurur ama aramaz', async () => {
    jest.spyOn(Linking, 'getInitialURL').mockResolvedValue('tel:%2B90555');
    await render();
    expect(typed()).toBe('+90555');
    expect(control.placeCall).not.toHaveBeenCalled();
  });
});

describe('Çift SIM', () => {
  const sims = [
    { id: 'sim-1', label: 'Hat 1' },
    { id: 'sim-2', label: 'Hat 2' },
  ];
  beforeEach(() => control.getPhoneAccounts.mockResolvedValue(sims));

  it('varsayılan SIM yoksa sorulur, seçilenle aranır', async () => {
    await render();
    await dial('555');
    await press('Call');
    expect(control.placeCall).not.toHaveBeenCalled();
    await press('Hat 2');
    expect(control.placeCall).toHaveBeenCalledWith('555', 'sim-2');
  });

  it('vazgeçilirse aranmaz', async () => {
    await render();
    await dial('555');
    await press('Call');
    await press('Cancel');
    expect(control.placeCall).not.toHaveBeenCalled();
  });

  it('varsayılan SIM varsa sorulmaz', async () => {
    updateSettings({ defaultSim: 'sim-1' });
    await render();
    await dial('555');
    await press('Call');
    expect(control.placeCall).toHaveBeenCalledWith('555', 'sim-1');
  });

  it('acil aramada SIM sorulmaz', async () => {
    control.isEmergencyNumber.mockReturnValue(true);
    await render();
    await dial('112');
    await press('Call');
    expect(control.placeCall).toHaveBeenCalledWith('112', null);
  });
});

it('tek SIM varsa sorulmadan o SIM ile aranır', async () => {
  control.getPhoneAccounts.mockResolvedValue([{ id: 'sim-1', label: 'Hat 1' }]);
  await render();
  await dial('555');
  await press('Call');
  expect(control.placeCall).toHaveBeenCalledWith('555', 'sim-1');
  await press('More options');
  await press('Settings');
  expect(texts()).not.toContain('SIM for calls');
  expect(texts()).toContain('2.0');
});

it('Ayarlar menüden açılır ve seçim kaydedilir', async () => {
  await render();
  await press('More options');
  await press('Settings');
  await press('Keypad tones');
  expect(NativeAppSettings.setString).toHaveBeenLastCalledWith(
    'settings',
    expect.stringContaining('"keypadTones":false'),
  );
});

describe('Dil ayarı', () => {
  afterEach(() => {
    act(() => updateSettings({ language: 'system' }));
  });

  it('varsayılan telefonun dilidir; seçilince arayüz hemen değişir', async () => {
    expect(getSettings().language).toBe('system');
    await render();
    await press('More options');
    await press('Settings');
    await press('Türkçe');
    expect(texts()).toContain('Tuş takımı sesleri');
    expect(NativeAppSettings.setString).toHaveBeenLastCalledWith(
      'settings',
      expect.stringContaining('"language":"tr"'),
    );
    await press('Telefonun dili');
    expect(texts()).toContain('Keypad tones');
  });
});

/** Yatay kaydırma: hareketi isteyen en içteki alan alır. */
const swipe = (from: ReactTestRenderer.ReactTestInstance, dx: number) => {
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
  return act(async () => {
    for (let node: ReactTestRenderer.ReactTestInstance | null = from; node; node = node.parent) {
      const { onMoveShouldSetResponderCapture: capture, onMoveShouldSetResponder: wants } = node.props;
      if (typeof node.type !== 'string' || !wants) {
        continue;
      }
      node.props.onStartShouldSetResponderCapture?.(touch(0, 1));
      capture?.(touch(dx, 20));
      if (wants(touch(dx, 20))) {
        node.props.onResponderGrant?.(touch(dx, 20));
        node.props.onResponderMove?.(touch(dx * 2, 40));
        node.props.onResponderRelease?.(touch(dx * 2, 60));
        return;
      }
    }
  });
};
const byLabel = (label: string) =>
  tree.root.findAll(n => typeof n.type === 'string' && n.props.accessibilityLabel === label)[0];
const goTo = async (tab: string) => {
  const tabs = tree.root.findAll(
    n => typeof n.props.onPress === 'function' && n.findAll(x => x.props.children === tab).length > 0,
  );
  await act(async () => {
    tabs[tabs.length - 1].props.onPress({ preventDefault() {}, defaultPrevented: false });
  });
};

describe('Kaydırma', () => {
  beforeEach(() => {
    contacts.list.mockResolvedValue([
      { id: 1, name: 'Tek', starred: false, photo: '' },
      { id: 2, name: 'Çift', starred: false, photo: '' },
      { id: 3, name: 'Yok', starred: false, photo: '' },
    ]);
    contacts.listPhones.mockResolvedValue([
      { contactId: 1, number: '555' },
      { contactId: 2, number: '666' },
      { contactId: 2, number: '777' },
    ]);
    jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  });

  it('Tuş takımında sola kaydırınca Son aramalar açılır', async () => {
    await render();
    expect(byLabel('Search')).toBeUndefined();
    await swipe(byLabel('5'), -80);
    expect(byLabel('Search')).toBeDefined();
  });

  it('kişide sağa kaydırınca aranır, sola kaydırınca mesaj açılır; varsayılan olarak açıktır', async () => {
    expect(getSettings().swipeActions).toBe(true);
    await render();
    await goTo('Contacts');
    await swipe(byLabel('Tek'), 80);
    expect(control.placeCall).toHaveBeenCalledWith('555', null);
    await swipe(byLabel('Tek'), -80);
    expect(Linking.openURL).toHaveBeenCalledWith('sms:555');
  });

  it('liste kayarken geçilen harf indekste öne çıkar', async () => {
    await render();
    await goTo('Contacts');
    const lists = tree.root.findAll(
      n =>
        typeof n.type === 'string' &&
        typeof n.props.onScroll === 'function' &&
        n.findAll(x => x.props.accessibilityLabel === 'Tek').length > 0,
    );
    const highlighted = () =>
      tree.root
        .findAll(n => (n.type as unknown) === Text && n.props.allowFontScaling === false)
        .filter(n => StyleSheet.flatten(n.props.style).color === '#2F6FED')
        .map(n => n.props.children);
    const scrollTo = (y: number) =>
      act(async () => {
        lists[0].props.onScroll({
          timeStamp: y,
          nativeEvent: {
            contentOffset: { x: 0, y },
            contentSize: { width: 390, height: 900 },
            layoutMeasurement: { width: 390, height: 300 },
          },
        });
      });
    expect(highlighted()).toEqual([]);
    await scrollTo(1);
    const first = highlighted();
    await scrollTo(110);
    expect(first).toHaveLength(1);
    expect(highlighted()).toHaveLength(1);
    expect(highlighted()).not.toEqual(first);
  });

  it('birden çok numarası olan kişide numara sorulur', async () => {
    await render();
    await goTo('Contacts');
    await swipe(byLabel('Çift'), 80);
    expect(control.placeCall).not.toHaveBeenCalled();
    await press('777');
    expect(control.placeCall).toHaveBeenCalledWith('777', null);
  });
});
