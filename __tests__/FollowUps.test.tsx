import React from 'react';
import { Alert, AlertButton, Linking, PermissionsAndroid, Text, TextInput } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';
import App from '../App';
import NativeCallControl from '../src/specs/NativeCallControl';
import NativeContacts from '../src/specs/NativeContacts';
import NativeDialerRole from '../src/specs/NativeDialerRole';
import NativeFollowUps from '../src/specs/NativeFollowUps';
import { getSettings, updateSettings } from '../src/store/settings';

const contacts = jest.mocked(NativeContacts);
const control = jest.mocked(NativeCallControl);
const followUps = jest.mocked(NativeFollowUps);

let tree: ReactTestRenderer.ReactTestRenderer;

const find = (label: string, event: string) =>
  tree.root.findAll(n => n.props.accessibilityLabel === label && typeof n.props[event] === 'function');
const press = (label: string, event = 'onPress') => act(async () => find(label, event)[0].props[event]());
const texts = () => tree.root.findAllByType(Text).map(n => [n.props.children].flat().join(''));
const field = (label: string) => tree.root.findAllByType(TextInput).find(n => n.props.accessibilityLabel === label)!;
const type = (label: string, text: string) => act(async () => field(label).props.onChangeText(text));
const render = () =>
  act(async () => {
    tree = ReactTestRenderer.create(<App />);
  });
const openSettings = async (row: string) => {
  await render();
  await press('More options');
  await press('Settings');
  await press(row);
};

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(NativeDialerRole).isDefaultDialer.mockReturnValue(true);
  jest.spyOn(PermissionsAndroid, 'check').mockResolvedValue(true);
  jest.spyOn(PermissionsAndroid, 'request').mockResolvedValue('granted');
  jest.spyOn(PermissionsAndroid, 'requestMultiple').mockResolvedValue({} as never);
  jest.spyOn(Linking, 'getInitialURL').mockResolvedValue(null);
  const ali = { id: 1, name: 'Ali Kaya', starred: false, photo: '' };
  contacts.list.mockResolvedValue([ali]);
  contacts.listPhones.mockResolvedValue([{ contactId: 1, number: '+905550000001' }]);
  contacts.getById.mockResolvedValue({ ...ali, numbers: [{ number: '+905550000001', label: 'Mobile' }] });
  updateSettings({ speedDial: {}, rejectMessages: null, rejectedReminder: true, afterCallNote: true });
});
afterEach(async () => act(async () => tree.unmount()));

describe('Hızlı arama', () => {
  it('kimse atanmamışsa uzun basmanın ek işlemi yoktur', async () => {
    await render();
    expect(find('2', 'onLongPress')).toHaveLength(0);
    await press('2');
    expect(field('Phone number').props.value).toBe('2');
  });

  it('atanan kişi alan boşken aranır, numara yazılırken aranmaz', async () => {
    updateSettings({ speedDial: { 2: { name: 'Ali Kaya', number: '+905550000001' } } });
    await render();
    await press('2', 'onLongPress');
    expect(control.placeCall).toHaveBeenCalledWith('+905550000001', null);
    await press('5');
    expect(find('2', 'onLongPress')).toHaveLength(0);
  });

  it("Ayarlar'dan atanır ve kaldırılır", async () => {
    await openSettings('Speed dial');
    await press('3, Choose contact');
    const rows = find('Ali Kaya', 'onPress');
    await act(async () => rows[rows.length - 1].props.onPress());
    expect(getSettings().speedDial).toEqual({ 3: { name: 'Ali Kaya', number: '+905550000001' } });
    await press('Remove, Ali Kaya');
    expect(getSettings().speedDial).toEqual({});
  });
});

it('ret mesajları eklenir, düzenlenir, silinir ve varsayılana döner', async () => {
  await openSettings('Decline messages');
  await type('New message', ' Busy ');
  await press('Add');
  expect(getSettings().rejectMessages).toHaveLength(5);
  expect(getSettings().rejectMessages?.[4]).toBe('Busy');
  await press('Edit message, Busy');
  await type('Edit message', 'Very busy');
  await press('Save');
  expect(getSettings().rejectMessages?.[4]).toBe('Very busy');
  await press("Remove, I'm in a meeting.");
  expect(getSettings().rejectMessages).not.toContain("I'm in a meeting.");
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
  await press('Restore default messages');
  await act(async () => (alert.mock.calls[0][2] as AlertButton[])[1].onPress?.());
  expect(getSettings().rejectMessages).toBeNull();
});

it('otomatik kayıt, açıklama kabul edilip mikrofon izni verilince açılır', async () => {
  const check = jest.spyOn(PermissionsAndroid, 'check');
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
  const answer = (i: number) =>
    act(async () => (alert.mock.calls[alert.mock.calls.length - 1][2] as AlertButton[])[i].onPress?.());
  updateSettings({ autoRecord: 'off' });
  await openSettings('Speed dial');
  check.mockResolvedValue(false);
  const request = jest.mocked(PermissionsAndroid.requestMultiple);
  request.mockClear();
  // Açıklama reddedilince sistem izni sorulmaz.
  await press('Record calls automatically');
  await answer(0);
  expect(request).not.toHaveBeenCalled();
  // Açıklama kabul edilir, sistem izni reddedilir.
  await press('Record calls automatically');
  await answer(1);
  expect(request).toHaveBeenCalledTimes(1);
  expect(getSettings().autoRecord).toBe('off');
  check.mockResolvedValue(true);
  await press('Record calls automatically');
  expect(getSettings().autoRecord).toBe('all');
  await act(async () => updateSettings({ autoRecord: 'off' }));
});

it('görüşmede Bluetooth kullanmama ayarı varsayılan olarak kapalıdır ve açılabilir', async () => {
  expect(getSettings().avoidBluetooth).toBe(false);
  await openSettings("Don't use Bluetooth for calls");
  expect(getSettings().avoidBluetooth).toBe(true);
  await press("Don't use Bluetooth for calls");
  expect(getSettings().avoidBluetooth).toBe(false);
});

it('hatırlatma ve not ekranı ayarlardan kapatılır', async () => {
  await openSettings('Remind me of declined calls');
  await press('Note screen after calls');
  expect(getSettings()).toMatchObject({ rejectedReminder: false, afterCallNote: false });
});

it('kişi detayında notlar ve hatırlatmalar görünür, onayla silinir', async () => {
  followUps.listNotes.mockResolvedValue([{ id: 7, text: 'Teklifi gönder', date: Date.now() }]);
  followUps.listReminders.mockResolvedValue([{ id: 9, date: Date.now() }]);
  await render();
  const tab = tree.root.findAll(
    n => typeof n.props.onPress === 'function' && n.findAll(c => c.props.children === 'Contacts').length > 0,
  );
  await act(async () => tab[tab.length - 1].props.onPress({ preventDefault() {}, defaultPrevented: false }));
  await press('Ali Kaya');
  expect(followUps.listNotes).toHaveBeenCalledWith(['+905550000001']);
  expect(texts()).toEqual(expect.arrayContaining(['Teklifi gönder', 'Call back reminder']));
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
  await press('Delete note, Teklifi gönder');
  expect(followUps.deleteNote).not.toHaveBeenCalled();
  await act(async () => (alert.mock.calls[0][2] as AlertButton[])[1].onPress?.());
  expect(followUps.deleteNote).toHaveBeenCalledWith(7);
  followUps.listNotes.mockResolvedValue([]);
  followUps.listReminders.mockResolvedValue([]);
});
