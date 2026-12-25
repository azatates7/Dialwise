import React from 'react';
import { Alert, AlertButton, Linking, PermissionsAndroid, Text, TextInput } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';
import App from '../App';
import { parseNumber } from '../src/screens/settings/BlockedNumbersScreen';
import { getSettings } from '../src/store/settings';
import NativeBlockedNumbers from '../src/specs/NativeBlockedNumbers';
import NativeContacts from '../src/specs/NativeContacts';
import NativeDialerRole from '../src/specs/NativeDialerRole';

const native = jest.mocked(NativeBlockedNumbers);
const contacts = jest.mocked(NativeContacts);

let tree: ReactTestRenderer.ReactTestRenderer;
let list: { number: string; name: string }[];
let alert: jest.SpyInstance;

const labels = () =>
  tree.root
    .findAll(n => typeof n.props.accessibilityLabel === 'string' && typeof n.props.onPress === 'function')
    .map(n => n.props.accessibilityLabel as string)
    .filter((l, i, all) => all.indexOf(l) === i);
const press = (label: string) =>
  act(async () => {
    tree.root
      .findAll(n => n.props.accessibilityLabel === label && typeof n.props.onPress === 'function')[0]
      .props.onPress();
  });
const answer = (text: string) =>
  act(async () => {
    const buttons = alert.mock.calls[alert.mock.calls.length - 1][2] as AlertButton[];
    buttons.find(b => b.text === text)!.onPress?.();
  });
const texts = () => tree.root.findAllByType(Text).map(n => [n.props.children].flat().join(''));
// Tuş takımının alanı da arkada bağlı durur; adıyla bulunur.
const field = () => tree.root.findAllByType(TextInput).find(n => n.props.accessibilityLabel === 'Number to block')!;
const type = (value: string) => act(async () => field().props.onChangeText(value));

const render = () =>
  act(async () => {
    tree = ReactTestRenderer.create(<App />);
  });
const openContact = async () => {
  await render();
  const tab = tree.root.findAll(
    n => typeof n.props.onPress === 'function' && n.findAll(c => c.props.children === 'Contacts').length > 0,
  );
  await act(async () => tab[tab.length - 1].props.onPress({ preventDefault() {}, defaultPrevented: false }));
  await press('Ali Kaya');
};
const openList = async () => {
  await render();
  await press('More options');
  await press('Settings');
  await press('Blocking and decline messages');
  await press('Blocked numbers');
};

beforeEach(() => {
  jest.clearAllMocks();
  list = [];
  alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
  jest.mocked(NativeDialerRole).isDefaultDialer.mockReturnValue(true);
  jest.spyOn(PermissionsAndroid, 'check').mockResolvedValue(true);
  jest.spyOn(PermissionsAndroid, 'requestMultiple').mockResolvedValue({} as never);
  jest.spyOn(Linking, 'getInitialURL').mockResolvedValue(null);
  native.list.mockImplementation(async () => [...list]);
  native.filterBlocked.mockImplementation(async numbers => numbers.filter(n => list.some(b => b.number === n)));
  native.block.mockImplementation(async number => {
    list = [{ number, name: '' }, ...list];
    return true;
  });
  native.unblock.mockImplementation(async number => {
    list = list.filter(b => b.number !== number);
  });
  const ali = { id: 1, name: 'Ali Kaya', starred: false, photo: '' };
  contacts.list.mockResolvedValue([ali]);
  contacts.listPhones.mockResolvedValue([{ contactId: 1, number: '+905550000001' }]);
  contacts.getById.mockResolvedValue({
    ...ali,
    numbers: [
      { number: '+905550000001', label: 'Mobile' },
      { number: '+902120000001', label: 'Work' },
    ],
  });
});
afterEach(async () => act(async () => tree?.unmount()));

describe('Kişi detayı', () => {
  it('engelle simgesi numaranın sağında, arama ve mesajdan öncedir', async () => {
    await openContact();
    const row = labels().filter(l => l.endsWith(', +905550000001'));
    expect(row).toEqual(['Block, +905550000001', 'Call, +905550000001', 'Message, +905550000001']);
  });

  it('onaydan sonra yalnızca o numarayı engeller; ikinci dokunuş engeli kaldırır', async () => {
    await openContact();
    await press('Block, +905550000001');
    expect(native.block).not.toHaveBeenCalled();
    await answer('Block');
    expect(native.block).toHaveBeenCalledWith('+905550000001');
    expect(texts()).toContain('Mobile · Blocked');
    expect(labels()).toContain('Block, +902120000001');
    await press('Unblock, +905550000001');
    expect(native.unblock).toHaveBeenCalledWith('+905550000001');
    expect(texts()).not.toContain('Mobile · Blocked');
  });

  it('varsayılan uygulama değilse varsayılan yapma önerilir', async () => {
    native.block.mockRejectedValue({ code: 'E_NOT_DEFAULT' });
    await openContact();
    await press('Block, +905550000001');
    await answer('Block');
    await answer('Set as default');
    expect(NativeDialerRole.requestDefaultDialer).toHaveBeenCalled();
  });
});

describe('Engellenen numaralar', () => {
  it('liste görünür; onaydan sonra silinir', async () => {
    list = [{ number: '+905550000009', name: 'Veli' }];
    await openList();
    expect(texts()).toEqual(expect.arrayContaining(['Veli', '+905550000009']));
    await press('Remove, Veli');
    expect(native.unblock).not.toHaveBeenCalled();
    await answer('Remove');
    expect(native.unblock).toHaveBeenCalledWith('+905550000009');
    expect(texts()).not.toContain('Veli');
  });

  it('yeni numara eklenir ve alan temizlenir', async () => {
    await openList();
    await type('0555 000 00 02');
    await press('Add');
    expect(native.block).toHaveBeenCalledWith('05550000002');
    expect(field().props.value).toBe('');
    expect(texts()).toContain('05550000002');
  });

  it('geçersiz, zaten engelli ve acil numarada uyarır, yazılan silinmez', async () => {
    await openList();
    await type('abc');
    await press('Add');
    expect(native.block).not.toHaveBeenCalled();
    expect(alert).toHaveBeenLastCalledWith('Enter a valid phone number');
    native.block.mockResolvedValueOnce(false);
    await type('05550000002');
    await press('Add');
    expect(alert).toHaveBeenLastCalledWith('This number is already blocked');
    native.block.mockRejectedValueOnce({ code: 'E_EMERGENCY' });
    await type('112');
    await press('Add');
    expect(alert).toHaveBeenLastCalledWith("Emergency numbers can't be blocked");
    expect(field().props.value).toBe('112');
  });

  it('varsayılan uygulama değilken ekleme alanı yerine açıklama gösterir', async () => {
    native.list.mockRejectedValue({ code: 'E_NOT_DEFAULT' });
    await openList();
    expect(texts()).toContain('To block numbers, make this your default phone app.');
    expect(labels()).not.toContain('Add');
  });
});

it('numara ayrıştırma', () => {
  expect(parseNumber(' +90 (555) 000-00-01 ')).toBe('+905550000001');
  expect(parseNumber('12')).toBeNull();
  expect(parseNumber('55+5')).toBeNull();
});

it("gizli numaraları engelleme varsayılan kapalıdır, Ayarlar'dan açılır", async () => {
  expect(getSettings().blockHidden).toBe(false);
  await render();
  await press('More options');
  await press('Settings');
  await press('Blocking and decline messages');
  await press('Block private numbers');
  expect(getSettings().blockHidden).toBe(true);
  await press('Block private numbers');
  expect(getSettings().blockHidden).toBe(false);
});
