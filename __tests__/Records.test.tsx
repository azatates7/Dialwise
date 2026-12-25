import React from 'react';
import { Alert, AlertButton, Linking, PermissionsAndroid, Text } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';
import App from '../App';
import { formatBytes } from '../src/i18n';
import type { Recording } from '../src/native/Recordings';
import NativeAppSettings from '../src/specs/NativeAppSettings';
import NativeCallLog from '../src/specs/NativeCallLog';
import NativeContacts from '../src/specs/NativeContacts';
import NativeDialerRole from '../src/specs/NativeDialerRole';
import NativeRecordings from '../src/specs/NativeRecordings';
import { getSettings, updateSettings } from '../src/store/settings';

const recordings = jest.mocked(NativeRecordings);
const recording = (id: number, over: Partial<Recording> = {}): Recording => ({
  id,
  number: `555${id}`,
  name: '',
  direction: 'in',
  date: Date.now() - id * 1000,
  durationMs: 60_000,
  sizeBytes: 480_000,
  silence: '',
  ...over,
});

let tree: ReactTestRenderer.ReactTestRenderer;

const nodes = (label: string | RegExp, event: string) =>
  tree.root.findAll(n => {
    const own = n.props.accessibilityLabel;
    const match = typeof label === 'string' ? own === label : label.test(own ?? '');
    return match && typeof n.props[event] === 'function';
  });
const press = (label: string | RegExp, event = 'onPress') => act(async () => nodes(label, event)[0].props[event]());
const texts = () => tree.root.findAllByType(Text).map(n => n.props.children);
const open = async (...labels: string[]) => {
  await act(async () => {
    tree = ReactTestRenderer.create(<App />);
  });
  await press('More options');
  for (const label of labels) {
    await press(label);
  }
};
const confirm = () => {
  const buttons = jest.mocked(Alert.alert).mock.calls[0][2] as AlertButton[];
  return act(async () => buttons.find(b => b.style === 'destructive')?.onPress?.());
};

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(NativeDialerRole).isDefaultDialer.mockReturnValue(true);
  jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
  jest.spyOn(Linking, 'getInitialURL').mockResolvedValue(null);
  jest.spyOn(PermissionsAndroid, 'check').mockResolvedValue(true);
  jest.spyOn(PermissionsAndroid, 'requestMultiple').mockResolvedValue({} as never);
  recordings.list.mockResolvedValue([recording(1, { name: 'Çağrı' }), recording(2, { direction: 'out' })]);
});
afterEach(async () => {
  await act(async () => tree?.unmount());
  updateSettings({ autoRecord: 'off', deleteAfterDays: 0 });
});

describe('Kayıtlar ekranı', () => {
  it('satır oynatıcıyı açar; kayıt çalar ve duraklar', async () => {
    await open('Recordings');
    await press(/^Çağrı/);
    await press('Play, Çağrı');
    expect(recordings.play).toHaveBeenCalledWith(1);
    await press('Speed: 1×');
    expect(recordings.setSpeed).toHaveBeenLastCalledWith(1.5);
    await press('Forward 10 seconds');
    expect(recordings.seekTo).toHaveBeenLastCalledWith(10_000);
    await press('Pause, Çağrı');
    expect(recordings.pause).toHaveBeenCalled();
    // Satır kapanınca oynatma biter.
    await press(/^Çağrı/);
    expect(recordings.stopPlayback).toHaveBeenCalledWith(1);
  });

  it('yuvarlak düğme satırı açıp hemen çalar, satırdaki çöp kutusu onayla siler', async () => {
    await open('Recordings');
    await press('Play, Çağrı');
    expect(recordings.play).toHaveBeenCalledWith(1);
    expect(nodes('Forward 10 seconds', 'onPress').length).toBeGreaterThan(0);
    await press('Delete, Çağrı');
    await confirm();
    expect(recordings.remove).toHaveBeenCalledWith([1]);
  });

  it('sessiz kayıtta nedeni yazar', async () => {
    const all = await recordings.list({ limit: 10, offset: 0 });
    recordings.list.mockResolvedValue([{ ...all[0], silence: 'blocked' }]);
    await open('Recordings');
    expect(tree.root.findAll(n => /Android blocked/.test(n.props.accessibilityLabel ?? '')).length).toBeGreaterThan(0);
    recordings.list.mockResolvedValue(all);
  });

  it('uzun basınca seçilen kayıtlar paylaşılamaz, onaydan sonra silinir', async () => {
    await open('Recordings');
    await press(/^Çağrı/, 'onLongPress');
    await press(/^5552/);
    expect(nodes('Share', 'onPress')).toHaveLength(0);
    await press('Delete');
    expect(recordings.remove).not.toHaveBeenCalled();
    await confirm();
    expect(recordings.remove).toHaveBeenCalledWith([1, 2]);
  });

  it('aramayla gizlenen seçili kayıt silinmez', async () => {
    await open('Recordings');
    await press(/^Çağrı/, 'onLongPress');
    await press(/^5552/);
    await act(async () => nodes('Search', 'onChangeText')[0].props.onChangeText('cagri'));
    await press('Delete');
    await confirm();
    expect(recordings.remove).toHaveBeenCalledWith([1]);
  });

  it('yön filtresi native sorguya gider', async () => {
    await open('Recordings');
    await press('Outgoing');
    expect(recordings.list).toHaveBeenLastCalledWith(expect.objectContaining({ direction: 'out' }));
  });

  it('50 kayıttan fazlası sayfa sayfa yüklenir', async () => {
    const all = Array.from({ length: 70 }, (_, i) => recording(i + 1));
    recordings.list.mockImplementation(async q => all.slice(q.offset, q.offset + q.limit));
    await open('Recordings');
    await act(async () => nodes('Search', 'onChangeText')[0].props.onChangeText('55570'));
    await act(async () => undefined);
    expect(recordings.list).toHaveBeenLastCalledWith({ limit: 50, offset: 50 });
    expect(nodes(/^55570/, 'onPress').length).toBeGreaterThan(0);
  });
});

describe('Otomatik kayıt ayarı', () => {
  it('varsayılan olarak kapalıdır ve açılınca tüm aramaları kaydeder', async () => {
    expect(getSettings().autoRecord).toBe('off');
    await open('Settings', 'Call recording');
    expect(texts()).not.toContain('All calls');
    await press('Record calls automatically');
    expect(getSettings().autoRecord).toBe('all');
    // AutoRecord.kt bu JSON'u okur.
    expect(NativeAppSettings.setString).toHaveBeenLastCalledWith(
      'settings',
      expect.stringContaining('"autoRecord":"all"'),
    );
    await press('Record calls automatically');
    expect(getSettings().autoRecord).toBe('off');
  });

  it('mikrofon izni verilmezse kapalı kalır', async () => {
    await open('Settings', 'Call recording');
    jest.mocked(PermissionsAndroid.check).mockResolvedValue(false);
    await press('Record calls automatically');
    // Açıklama kabul edilir, sistem izni verilmez.
    const buttons = jest.mocked(Alert.alert).mock.calls[0][2] as AlertButton[];
    await act(async () => buttons[1].onPress?.());
    expect(PermissionsAndroid.requestMultiple).toHaveBeenCalledWith(['android.permission.RECORD_AUDIO']);
    expect(getSettings().autoRecord).toBe('off');
  });

  it('kaydedilecek kişiler seçilir', async () => {
    const contact = { id: 7, name: 'Ayşe', starred: false, photo: '' };
    jest.mocked(NativeContacts).list.mockResolvedValue([contact]);
    updateSettings({ autoRecord: 'selected' });
    await open('Settings', 'Call recording', 'Contacts to record');
    await press('Ayşe');
    expect(recordings.setAutoRecordContact).toHaveBeenCalledWith(7, true);
  });

  it('eski kayıtları silme onay ister', async () => {
    await open('Settings', 'Call recording', 'After 30 days');
    expect(getSettings().deleteAfterDays).toBe(0);
    expect(recordings.cleanUp).not.toHaveBeenCalled();
    await confirm();
    expect(getSettings().deleteAfterDays).toBe(30);
    expect(recordings.cleanUp).toHaveBeenCalled();
  });
});

it('Gizlilik politikası Ayarlardan açılır', async () => {
  await open('Settings', 'Privacy policy');
  expect(texts()).toContain("We don't collect your data");
});

it('Son aramalar satırından kayıt dinlenir', async () => {
  jest
    .mocked(NativeCallLog)
    .query.mockResolvedValue([
      { id: 1, number: '', name: '', type: 'incoming', date: Date.now(), duration: 60, simSlot: 0, recordingId: 9 },
    ]);
  await act(async () => {
    tree = ReactTestRenderer.create(<App />);
  });
  const tabs = tree.root.findAll(
    n => typeof n.props.onPress === 'function' && n.findAll(x => x.props.children === 'Recents').length > 0,
  );
  await act(async () => tabs[tabs.length - 1].props.onPress({ preventDefault() {}, defaultPrevented: false }));
  await press(/^Private number.*Recorded/);
  // Gizli numara aranamaz, ama kaydı dinlenebilir.
  expect(nodes('Message', 'onPress')).toHaveLength(0);
  await press('Listen');
  expect(recordings.play).toHaveBeenCalledWith(9);
});

it('dosya boyutu dile göre biçimlenir', () => {
  expect(formatBytes(1_572_864, 'tr')).toBe('1,5 MB');
  expect(formatBytes(1_572_864, 'en')).toBe('1.5 MB');
  expect(formatBytes(20_480, 'en')).toBe('20 KB');
});
