import React from 'react';
import { Linking, Text } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';
import App from '../../App';
import en from '../../src/i18n/en.json';
import { translate } from '../../src/i18n';
import { formatNumber } from '../../src/native/phoneFormat';
import { searchSettings } from '../../src/screens/settings/settingsIndex';
import NativeContactEditor from '../../src/specs/NativeContactEditor';
import NativeContacts from '../../src/specs/NativeContacts';
import NativeDevice from '../../src/specs/NativeDevice';
import NativeFollowUps from '../../src/specs/NativeFollowUps';

// Android'e özel modüller iPhone'da yok; biri yüklenirse uygulama açılışta kapanır.
const missing = (name: string) => () => {
  throw new Error(`${name} is not available on iPhone`);
};
jest.mock('../../src/specs/NativeCallControl', () => missing('CallControl')());
jest.mock('../../src/specs/NativeCallLog', () => missing('CallLog')());
jest.mock('../../src/specs/NativeRecordings', () => missing('Recordings')());
jest.mock('../../src/specs/NativeBlockedNumbers', () => missing('BlockedNumbers')());
jest.mock('../../src/specs/NativeDialerRole', () => missing('DialerRole')());

const device = jest.mocked(NativeDevice);
const contacts = jest.mocked(NativeContacts);
const editor = jest.mocked(NativeContactEditor);
const followUps = jest.mocked(NativeFollowUps);

let tree: ReactTestRenderer.ReactTestRenderer;
const render = () =>
  act(async () => {
    tree = ReactTestRenderer.create(<App />);
  });
const labelled = (label: string, event = 'onPress') =>
  tree.root.findAll(n => n.props.accessibilityLabel === label && typeof n.props[event] === 'function');
const press = (label: string, event = 'onPress') =>
  act(async () => {
    labelled(label, event)[0].props[event]();
  });
const texts = () => tree.root.findAllByType(Text).map(n => n.props.children);

// Adresler bir kez dinlenmeye başlar; dinleyici testler arasında saklanır.
let openLink = () => undefined as void;
device.onLink.mockImplementation(handler => {
  openLink = handler as () => void;
  return { remove: jest.fn() } as never;
});

beforeEach(() => {
  jest.clearAllMocks();
  device.contactsPermission.mockReturnValue('granted');
  device.takeLink.mockReturnValue('');
  jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  jest.spyOn(Linking, 'openSettings').mockResolvedValue(undefined);
  contacts.list.mockResolvedValue([{ id: 1, name: 'Ali Veli', starred: false, photo: '' }]);
  contacts.listPhones.mockResolvedValue([{ contactId: 1, number: '+90 555 000 00 00', label: 'Mobile' }]);
  contacts.getById.mockResolvedValue({
    id: 1,
    name: 'Ali Veli',
    starred: false,
    photo: '',
    numbers: [{ number: '+90 555 000 00 00', label: 'Mobile' }],
  });
});
afterEach(async () => act(async () => tree?.unmount()));

it('yalnızca Tuş takımı ve Kişiler sekmesi var; arama, kayıt ve varsayılan uygulama ekranı yok', async () => {
  await render();
  expect(texts()).toEqual(expect.arrayContaining([en['tabs.keypad'], en['tabs.contacts']]));
  expect(texts()).not.toContain(en['tabs.recents']);
  expect(texts()).not.toContain(en['onboarding.title']);
  await press(en['menu.more']);
  expect(texts()).toEqual(expect.arrayContaining([en['menu.notes'], en['menu.settings']]));
  for (const key of ['menu.records', 'menu.groups', 'menu.duplicates'] as const) {
    expect(texts()).not.toContain(en[key]);
  }
});

it('arama ve mesaj iPhone uygulamalarına verilir; tuş sesi çalar', async () => {
  await render();
  await press('5', 'onPressIn');
  expect(device.playKeyTone).toHaveBeenCalledWith('5');
  for (const key of ['*', '5', '#']) {
    await press(key);
  }
  await press(en['call.call']);
  expect(Linking.openURL).toHaveBeenCalledWith('tel:*5%23');
});

it('kişi sayfasında hatırlatma kurulur; geçmiş, engelleme ve Android araçları görünmez', async () => {
  await render();
  device.takeLink.mockReturnValueOnce('dialwise://contact/1');
  await act(async () => openLink());
  expect(texts()).toContain('Ali Veli');
  expect(texts()).not.toContain(en['contacts.history']);
  expect(labelled(`${en['blocked.block']}, +90 555 000 00 00`)).toHaveLength(0);
  const menus = labelled(en['menu.more']);
  await act(async () => {
    menus[menus.length - 1].props.onPress();
  });
  expect(texts()).not.toContain(en['contacts.ringtone']);
  expect(texts()).not.toContain(en['menu.groups']);
  await press(en['followUp.remind']);
  await press(en['followUp.hour']);
  expect(followUps.save).toHaveBeenCalledWith('+90 555 000 00 00', '', expect.any(Number));
  expect(device.showToast).toHaveBeenCalled();
});

it('rehber izni: ilk açılışta sistem sorar, reddedildiyse iPhone Ayarları açılır', async () => {
  device.contactsPermission.mockReturnValue('undetermined');
  await render();
  expect(device.requestContacts).toHaveBeenCalledTimes(1);
  await act(async () => tree.unmount());

  device.contactsPermission.mockReturnValue('denied');
  await render();
  await press(`${en['tabs.contacts']}, tab, 2 of 2`);
  await press(en['recents.allow']);
  expect(Linking.openSettings).toHaveBeenCalled();
  expect(editor.save).not.toHaveBeenCalled();
});

it("ayar aramasında yalnızca iPhone'daki ayarlar çıkar", () => {
  const t = (key: Parameters<typeof translate>[1]) => translate('en', key);
  const all = searchSettings('', t, true).map(m => m.title);
  expect(all).toEqual([
    'settings.keypadTones',
    'settings.swipe',
    'speed.title',
    'birthday.setting',
    'backup.saveNotes',
    'backup.restoreNotes',
    'backup.exportContacts',
    'backup.importContacts',
    'settings.theme',
    'settings.language',
  ]);
});

it('iPhone metinlerinde Android, SIM veya kayıt geçmez', () => {
  for (const lang of ['en', 'tr'] as const) {
    for (const key of [
      'privacy.access',
      'privacy.recordings',
      'privacy.backup',
      'privacy.delete',
      'contacts.deleteDetail',
      'backup.noRecordings',
    ] as const) {
      expect(translate(lang, key)).not.toMatch(/Android|SIM|recording|ses kay/i);
    }
  }
});

it('numara biçimi', () => {
  expect(formatNumber('+905550000000')).toBe('+90 555 000 00 00');
  expect(formatNumber('0555-000 0000,12')).toBe('0555 000 00 00,12');
  expect(formatNumber('112')).toBe('112');
  expect(formatNumber('+1 650 253 0000')).toBe('+1 650 253 0000');
});
