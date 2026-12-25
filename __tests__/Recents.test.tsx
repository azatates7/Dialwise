import React from 'react';
import { Alert, Linking, PermissionsAndroid, Text, TextInput, ToastAndroid } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SimPickerHost } from '../src/components/SimPicker';
import type { CallLogEntry } from '../src/native/CallLog';
import { groupByDay, groupCalls } from '../src/screens/recents/callLogView';
import { RecentsScreen } from '../src/screens/recents/RecentsScreen';
import NativeCallControl from '../src/specs/NativeCallControl';
import NativeCallLog from '../src/specs/NativeCallLog';
import NativeFollowUps from '../src/specs/NativeFollowUps';
import NativeDialerRole from '../src/specs/NativeDialerRole';

const log = jest.mocked(NativeCallLog);
const role = jest.mocked(NativeDialerRole);

const entry = (id: number, over: Partial<CallLogEntry> = {}): CallLogEntry => ({
  id,
  number: '+905550000000',
  name: '',
  type: 'incoming',
  date: Date.now(),
  duration: 60,
  simSlot: 0,
  recordingId: 0,
  ...over,
});

const Stack = createNativeStackNavigator();

describe('groupByDay', () => {
  const now = new Date(2026, 11, 23, 15, 0);
  const at = (day: number, hour: number) => new Date(2026, 11, day, hour).getTime();
  const entries = [
    entry(4, { date: at(23, 14) }),
    entry(3, { date: at(23, 0) }),
    entry(2, { date: at(22, 23) }),
    entry(1, { date: at(20, 9) }),
  ];

  it('TR ve EN bölümleri', () => {
    const tr = groupByDay(entries, now, 'tr', { today: 'Bugün', yesterday: 'Dün' });
    expect(tr.map(s => [s.title, s.data.map(e => e.id)])).toEqual([
      ['Bugün', [4, 3]],
      ['Dün', [2]],
      ['20 Aralık', [1]],
    ]);
    const en = groupByDay(entries, now, 'en', { today: 'Today', yesterday: 'Yesterday' });
    expect(en.map(s => s.title)).toEqual(['Today', 'Yesterday', 'Dec 20']);
  });

  it('boş liste', () => {
    expect(groupByDay([], now, 'tr', { today: '', yesterday: '' })).toEqual([]);
  });
});

it('groupCalls: yalnızca art arda ve aynı numara birleşir, gizli numaralar birleşmez', () => {
  const ids = groupCalls([
    entry(6, { number: '+905550000001' }),
    entry(5, { number: '05550000001' }),
    entry(4, { number: '+905550000002' }),
    entry(3, { number: '+905550000001' }),
    entry(2, { number: '' }),
    entry(1, { number: '' }),
  ]).map(g => g.calls.map(c => c.id));
  expect(ids).toEqual([[6, 5], [4], [3], [2], [1]]);
});

describe('Son aramalar ekranı', () => {
  let tree: ReactTestRenderer.ReactTestRenderer;
  let permission: jest.SpyInstance;

  const render = async () => {
    await act(async () => {
      tree = ReactTestRenderer.create(
        <NavigationContainer>
          <Stack.Navigator screenOptions={{ headerShown: false }}>
            <Stack.Screen name="Recents" component={RecentsScreen} />
          </Stack.Navigator>
          <SimPickerHost />
        </NavigationContainer>,
      );
    });
  };
  const press = (label: string | RegExp) =>
    act(async () => {
      tree.root
        .find(
          n =>
            typeof n.props.onPress === 'function' &&
            typeof n.props.accessibilityLabel === 'string' &&
            (typeof label === 'string' ? n.props.accessibilityLabel === label : label.test(n.props.accessibilityLabel)),
        )
        .props.onPress();
    });
  const texts = () => tree.root.findAllByType(Text).map(n => n.props.children);

  beforeEach(() => {
    jest.clearAllMocks();
    role.isDefaultDialer.mockReturnValue(true);
    permission = jest.spyOn(PermissionsAndroid, 'check').mockResolvedValue(true);
    jest.spyOn(PermissionsAndroid, 'request').mockResolvedValue('granted');
    jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  });
  afterEach(async () => act(async () => tree.unmount()));

  it('varsayılan telefon uygulaması değilken geçmiş okunmaz ve izni istenmez', async () => {
    role.isDefaultDialer.mockReturnValue(false);
    role.requestDefaultDialer.mockResolvedValueOnce(false);
    const request = jest.spyOn(PermissionsAndroid, 'requestMultiple').mockResolvedValue({} as never);
    await render();
    await press('Set as default');
    expect(role.requestDefaultDialer).toHaveBeenCalled();
    expect(request).not.toHaveBeenCalled();
    expect(log.query).not.toHaveBeenCalled();
  });

  it('satır açılınca ara ve mesaj çalışır', async () => {
    log.query.mockResolvedValue([entry(1, { name: 'Ayşe' })]);
    await render();
    expect(tree.root.findAllByProps({ accessibilityLabel: 'Message' })).toHaveLength(0);
    await press('Call, Ayşe');
    expect(NativeCallControl.placeCall).toHaveBeenCalledWith('+905550000000', null);
    await press(/^Ayşe/);
    await press('Message');
    expect(Linking.openURL).toHaveBeenCalledWith('sms:%2B905550000000');
  });

  it('Cevapsız filtresi yalnızca cevapsızları sorgular', async () => {
    log.query.mockResolvedValue([]);
    await render();
    await press('Missed');
    expect(log.query).toHaveBeenLastCalledWith({ limit: 50, offset: 0, type: 'missed' });
    expect(texts()).toContain('No missed calls');
  });

  it('cevapsız arama görülünce okundu sayılır', async () => {
    log.query.mockResolvedValue([entry(1, { type: 'missed' })]);
    await render();
    expect(log.markMissedAsRead).toHaveBeenCalled();
  });

  it('izin yoksa geçmiş sorgulanmaz, izin istenir', async () => {
    permission.mockResolvedValue(false);
    await render();
    expect(log.query).not.toHaveBeenCalled();
    expect(texts()).toContain('Allow access');
  });

  it('gizli numarada işlem sunulmaz', async () => {
    log.query.mockResolvedValue([entry(1, { number: '' })]);
    await render();
    await press(/^Private/);
    expect(tree.root.findAllByProps({ accessibilityLabel: 'Message' })).toHaveLength(0);
    expect(tree.root.findAll(n => /^Call,/.test(n.props.accessibilityLabel ?? ''))).toHaveLength(0);
  });

  it('gelen ve giden filtreleri', async () => {
    log.query.mockResolvedValue([]);
    await render();
    await press('Incoming');
    expect(log.query).toHaveBeenLastCalledWith({ limit: 50, offset: 0, type: 'incoming' });
    await press('Outgoing');
    expect(log.query).toHaveBeenLastCalledWith({ limit: 50, offset: 0, type: 'outgoing' });
  });

  it('hatırlatma yalnızca cevapsız kalan aramalarda kurulur', async () => {
    const save = jest.mocked(NativeFollowUps).save;
    jest.spyOn(ToastAndroid, 'show').mockImplementation(() => undefined);
    log.query.mockResolvedValue([
      entry(1, { name: 'Cevaplanan' }),
      entry(2, { name: 'Konuşulan', type: 'outgoing' }),
      entry(3, { name: 'Açmayan', type: 'outgoing', duration: 0 }),
      entry(4, { name: 'Kaçan', type: 'missed', duration: 0 }),
    ]);
    await render();
    const offered = () => tree.root.findAllByProps({ accessibilityLabel: 'Remind me' }).length > 0;
    for (const [name, expected] of [
      ['Cevaplanan', false],
      ['Konuşulan', false],
      ['Açmayan', true],
      ['Kaçan', true],
    ] as const) {
      await press(new RegExp(`^${name}`));
      expect([name, offered()]).toEqual([name, expected]);
    }
    const before = Date.now();
    await press('Remind me');
    await press('In 1 hour');
    expect(save).toHaveBeenCalledWith('+905550000000', '', expect.any(Number));
    expect(Math.abs(save.mock.calls[0][2] - before - 3600_000)).toBeLessThan(5000);
  });

  it('art arda aramalar tek satırdır; açılınca hepsi görünür ve birlikte seçilir', async () => {
    jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    log.query.mockResolvedValue([
      entry(3, { name: 'Ayşe', type: 'missed', duration: 0 }),
      entry(2, { name: 'Ayşe', recordingId: 7 }),
      entry(1, { name: 'Cem' }),
    ]);
    await render();
    expect(tree.root.findAll(n => /^Listen/.test(n.props.accessibilityLabel ?? ''))).toHaveLength(0);
    await press(/^Ayşe \(2\), Missed/);
    expect(tree.root.findAll(n => /^Listen, Incoming/.test(n.props.accessibilityLabel ?? '')).length).toBeGreaterThan(
      0,
    );
    await act(async () => {
      tree.root
        .find(n => typeof n.props.onLongPress === 'function' && /^Ayşe/.test(n.props.accessibilityLabel))
        .props.onLongPress();
    });
    expect(texts()).toContain('2 selected');
  });

  describe('silme', () => {
    const hold = (label: RegExp) =>
      act(async () => {
        tree.root
          .find(n => typeof n.props.onLongPress === 'function' && label.test(n.props.accessibilityLabel))
          .props.onLongPress();
      });
    /** Onay penceresinin son düğmesi. */
    const confirm = (alert: jest.SpyInstance) => act(async () => alert.mock.lastCall[2].at(-1).onPress());
    let alert: jest.SpyInstance;

    beforeEach(async () => {
      alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
      jest.spyOn(PermissionsAndroid, 'requestMultiple').mockResolvedValue({} as never);
      log.query.mockResolvedValue([entry(1, { name: 'Ayşe' }), entry(2, { name: 'Cem' }), entry(3, { name: 'Efe' })]);
      await render();
    });

    it('seçilenler yalnızca onaydan sonra silinir', async () => {
      await hold(/^Ayşe/);
      await press(/^Efe/);
      await press('Delete');
      expect(log.remove).not.toHaveBeenCalled();
      await confirm(alert);
      expect(log.remove).toHaveBeenCalledWith([1, 3]);
      expect(tree.root.findAllByProps({ accessibilityLabel: 'Delete' })).toHaveLength(0);
    });

    it('tümünü seç, aramada yalnızca sonuçları kapsar; arama kapanınca seçim kalkar', async () => {
      await press('Search');
      await act(async () => tree.root.findByType(TextInput).props.onChangeText('cem'));
      await hold(/^Cem/);
      await press('Select all');
      await press('Delete');
      await confirm(alert);
      expect(log.remove).toHaveBeenCalledWith([2]);
      await hold(/^Cem/);
      await press('Select all');
      await press('Close');
      expect(tree.root.findAllByProps({ accessibilityLabel: 'Delete' })).toHaveLength(0);
    });
  });
});
