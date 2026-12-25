import React from 'react';
import { Linking, PermissionsAndroid, ScrollView, StyleSheet, Text, TextInput, ToastAndroid } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';
import App from '../App';
import NativeAppSettings from '../src/specs/NativeAppSettings';
import type { CallLogEntry } from '../src/native/CallLog';
import NativeCallControl from '../src/specs/NativeCallControl';
import NativeCallLog from '../src/specs/NativeCallLog';
import NativeContacts from '../src/specs/NativeContacts';
import NativeDialerRole from '../src/specs/NativeDialerRole';
import { getSettings, updateSettings } from '../src/store/settings';
import { darkColors, lightColors } from '../src/theme/colors';

const control = jest.mocked(NativeCallControl);
const contacts = jest.mocked(NativeContacts);
const role = jest.mocked(NativeDialerRole);

let tree: ReactTestRenderer.ReactTestRenderer;

const render = async () => {
  await act(async () => {
    tree = ReactTestRenderer.create(<App />);
  });
};
const press = (label: string, event = 'onPress', value?: string) =>
  act(async () => {
    const found = tree.root.findAll(n => n.props.accessibilityLabel === label && typeof n.props[event] === 'function');
    found[0].props[event](value);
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
      simSlot: 0,
      simLabel: '',
      canSplit: false,
      canDrop: false,
      postDial: '',
    },
  ]);
  const listen = jest.spyOn(Linking, 'addEventListener');
  await render();
  await press('Return to call');
  expect(control.showInCall).toHaveBeenCalledTimes(1);
  await press('More options');
  await press('Settings');
  expect(texts()).toContain('Contacts and speed dial');
  const open = listen.mock.calls.find(([type]) => type === 'url')?.[1];
  await act(async () => {
    open?.({ url: 'tel:' });
  });
  expect(texts()).not.toContain('Contacts and speed dial');
  expect(tree.root.findAllByType(TextInput)).toHaveLength(1);
  control.getActiveCalls.mockReturnValue([]);
});

it('görüşme yokken "Görüşmeye dön" görünmez', async () => {
  await render();
  expect(texts()).not.toContain('Return to call');
});

it("cevapsız arama bildirimi Son aramalar'ı açar", async () => {
  const listen = jest.spyOn(Linking, 'addEventListener');
  await render();
  const handlers = listen.mock.calls.filter(([type]) => type === 'url').map(([, handler]) => handler);
  await press('More options');
  await press('Settings');
  await act(async () => handlers.forEach(open => open({ url: 'dialwise://recents' } as never)));
  expect(texts()).toContain('No calls yet');
});

describe('Tuş takımı', () => {
  it('1 basılı tutulunca sesli mesaj aranır; numara yoksa uyarı çıkar, numara yazarken aramaz', async () => {
    const toast = jest.spyOn(ToastAndroid, 'show').mockImplementation(() => undefined);
    await render();
    await press('1', 'onLongPress');
    expect(control.callVoicemail).toHaveBeenCalledWith(null);
    expect(toast).not.toHaveBeenCalled();
    control.callVoicemail.mockResolvedValueOnce(false);
    await press('1', 'onLongPress');
    expect(toast).toHaveBeenCalledWith(expect.stringContaining('voicemail'), ToastAndroid.LONG);
    await dial('5');
    expect(
      tree.root.findAll(n => n.props.accessibilityLabel === '1' && typeof n.props.onLongPress === 'function'),
    ).toHaveLength(0);
  });

  it('dahili numara: * bekleme, # onay işareti ekler', async () => {
    await render();
    await dial('5');
    await press('*', 'onLongPress');
    await press('#', 'onLongPress');
    await dial('2');
    expect(typed()).toBe('5,;2');
  });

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

describe('Son arananlar ve alt menü', () => {
  const made = (id: number, number: string, name = ''): CallLogEntry => ({
    id,
    number,
    name,
    type: 'outgoing',
    date: Date.now(),
    duration: 0,
    simSlot: 0,
    recordingId: 0,
  });
  beforeEach(() => jest.spyOn(PermissionsAndroid, 'check').mockResolvedValue(true));
  afterEach(() => {
    jest.mocked(NativeCallLog).query.mockResolvedValue([]);
    jest.mocked(NativeCallLog).countNewMissed.mockResolvedValue(0);
  });

  it('en son aranan iki farklı kişi görünür, tek dokunuşla aranır; yazınca kaybolur', async () => {
    jest
      .mocked(NativeCallLog)
      .query.mockResolvedValue([
        made(4, '+905550000001', 'Ali'),
        made(3, '05550000001', 'Ali'),
        made(2, '+905550000002'),
        made(1, '+905550000003', 'Cem'),
      ]);
    await render();
    expect(texts()).toEqual(expect.arrayContaining(['Recently called', 'Ali', '+905550000002']));
    expect(texts()).not.toContain('Cem');
    await press('Call, Ali');
    expect(control.placeCall).toHaveBeenCalledWith('+905550000001', null);
    await dial('5');
    expect(texts()).not.toContain('Recently called');
  });

  it('görülmemiş cevapsız arama sayısı Son aramalar ikonunda yazar', async () => {
    await render();
    expect(texts()).not.toContain(3);
    await act(async () => tree.unmount());
    jest.mocked(NativeCallLog).countNewMissed.mockResolvedValue(3);
    await render();
    expect(texts()).toContain(3);
  });
});

it('Ayarlarda ara, ayarın bulunduğu bölümü açar', async () => {
  await render();
  await press('More options');
  await press('Settings');
  await press('Search', 'onChangeText', 'bluetooth');
  expect(texts()).not.toContain('Language');
  await press("Don't use Bluetooth for calls");
  expect(texts()).toContain('Flip to silence the ringer');
});

describe('Favoriler', () => {
  const ayse = { id: 1, name: 'Ayşe Yılmaz', starred: true, photo: '' };
  const can = { id: 2, name: 'Can Koç', starred: false, photo: '' };
  const pressRow = async (name: string) => {
    const rows = tree.root.findAll(n => n.props.accessibilityLabel === name && typeof n.props.onPress === 'function');
    await act(async () => rows[rows.length - 1].props.onPress());
  };
  let toast: jest.SpyInstance;
  beforeEach(() => {
    toast = jest.spyOn(ToastAndroid, 'show').mockImplementation(() => undefined);
    contacts.list.mockResolvedValue([ayse, can]);
  });
  afterEach(() => {
    contacts.list.mockResolvedValue([]);
    contacts.getById.mockResolvedValue(null);
  });

  it('Ekle ile seçilen kişi uygulama içinde favori olur ve listede görünür', async () => {
    await render();
    await goTo('Contacts');
    await press('Add to favorites');
    contacts.list.mockResolvedValue([ayse, { ...can, starred: true }]);
    await pressRow('Can Koç');
    expect(contacts.setStarred.mock.calls).toEqual([[2, true]]);
    expect(texts()).toEqual(expect.arrayContaining(['Ayşe', 'Can']));
    expect(toast).not.toHaveBeenCalled();
  });

  it('kişi detayındaki yıldız favoriden çıkarır', async () => {
    contacts.getById.mockResolvedValue({ ...ayse, numbers: [] });
    await render();
    await goTo('Contacts');
    await pressRow('Ayşe Yılmaz');
    contacts.getById.mockResolvedValue({ ...ayse, starred: false, numbers: [] });
    await press('Remove from favorites');
    expect(contacts.setStarred.mock.calls).toEqual([[1, false]]);
    expect(tree.root.findAllByProps({ accessibilityLabel: 'Remove from favorites' })).toHaveLength(0);
  });

  it('yazma izni verilmezse rehbere dokunulmaz, nedeni söylenir', async () => {
    const { WRITE_CONTACTS } = PermissionsAndroid.PERMISSIONS;
    jest.spyOn(PermissionsAndroid, 'check').mockImplementation(async p => p !== WRITE_CONTACTS);
    await render();
    await goTo('Contacts');
    await press('Add to favorites');
    await pressRow('Can Koç');
    expect(PermissionsAndroid.requestMultiple).toHaveBeenLastCalledWith([WRITE_CONTACTS]);
    expect(contacts.setStarred).not.toHaveBeenCalled();
    expect(toast).toHaveBeenCalledWith('Allow contacts access to change favorites', ToastAndroid.LONG);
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
  expect(texts()).toContain('4.0');
  await press('Calls and ringing');
  expect(texts()).not.toContain('SIM for calls');
});

it('Ayarlar menüden açılır ve seçim kaydedilir', async () => {
  await render();
  await press('More options');
  await press('Settings');
  await press('Calls and ringing');
  await press('Keypad tones');
  expect(NativeAppSettings.setString).toHaveBeenLastCalledWith(
    'settings',
    expect.stringContaining('"keypadTones":false'),
  );
});

describe('Tema ayarı', () => {
  afterEach(() => {
    act(() => updateSettings({ theme: 'system' }));
  });

  const background = () => StyleSheet.flatten(tree.root.findAllByType(ScrollView).at(-1)?.props.style).backgroundColor;

  it('varsayılan telefonun temasıdır; seçim hemen uygulanır ve geri alınır', async () => {
    expect(getSettings().theme).toBe('system');
    await render();
    await press('More options');
    await press('Settings');
    await press('Theme');
    expect(background()).toBe(lightColors.background);
    await press('Dark');
    expect(background()).toBe(darkColors.background);
    expect(NativeAppSettings.setString).toHaveBeenLastCalledWith('settings', expect.stringContaining('"theme":"dark"'));
    await press('Use phone theme');
    expect(background()).toBe(lightColors.background);
  });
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
    await press('Language');
    await press('Türkçe');
    expect(texts()).toContain('Telefonun dili');
    expect(NativeAppSettings.setString).toHaveBeenLastCalledWith(
      'settings',
      expect.stringContaining('"language":"tr"'),
    );
    await press('Telefonun dili');
    expect(texts()).toContain('Same as phone');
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

  it('yalnızca açık sekme dokunulabilir ve okunur; ilk sekmede geri kaydırma bir şey değiştirmez', async () => {
    await render();
    const pages = () =>
      tree.root
        .findAll(n => typeof n.type === 'string' && n.props.importantForAccessibility !== undefined)
        .filter(n => StyleSheet.flatten(n.props.style)?.transform && n.props.pointerEvents !== undefined)
        .map(n => n.props.pointerEvents);
    await swipe(byLabel('5'), 80);
    expect(pages()[0]).toBe('auto');
    await swipe(byLabel('5'), -80);
    expect(pages().slice(0, 2)).toEqual(['none', 'auto']);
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
