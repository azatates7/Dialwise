import React from 'react';
import { Alert, AlertButton, DeviceEventEmitter, Linking, PermissionsAndroid, ToastAndroid } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';
import App from '../App';
import { PickContactRoot } from '../src/app/PickContactRoot';
import type { ContactCard } from '../src/native/ContactEditor';
import NativeAppSettings from '../src/specs/NativeAppSettings';
import NativeContactEditor from '../src/specs/NativeContactEditor';
import NativeContacts from '../src/specs/NativeContacts';
import NativeDialerRole from '../src/specs/NativeDialerRole';
import NativeTransfer from '../src/specs/NativeTransfer';

const contacts = jest.mocked(NativeContacts);
const editor = jest.mocked(NativeContactEditor);
const transfer = jest.mocked(NativeTransfer);
const people = ['Ali Kaya', 'Banu Demir', 'Can Arslan', 'Derya Ak'].map((name, i) => ({
  id: i + 1,
  name,
  starred: false,
  photo: '',
}));
const card = (over: Partial<ContactCard> = {}): ContactCard => ({
  ...people[0],
  phones: [{ ids: [11], value: '+905550000001', type: 2, label: 'Mobile', readOnly: false }],
  emails: [],
  addresses: [],
  websites: [],
  company: '',
  title: '',
  birthday: '',
  note: '',
  groups: [],
  ringtone: '',
  accounts: [''],
  links: [],
  ...over,
});

let tree: ReactTestRenderer.ReactTestRenderer;
let toast: jest.SpyInstance;
let alert: jest.SpyInstance;
let openUrl: (url: string) => void;

const find = (label: string, event = 'onPress') =>
  tree.root.findAll(n => n.props.accessibilityLabel === label && typeof n.props[event] === 'function');
const press = (label: string, event = 'onPress') =>
  act(async () => {
    find(label, event).at(-1)?.props[event]();
  });
const type = (label: string, text: string) =>
  act(async () => {
    find(label, 'onChangeText').at(-1)?.props.onChangeText(text);
  });
const openContacts = async () => {
  await act(async () => {
    tree = ReactTestRenderer.create(<App />);
  });
  const tab = tree.root.findAll(
    n => typeof n.props.onPress === 'function' && n.findAll(c => c.props.children === 'Contacts').length > 0,
  );
  await act(async () => tab[tab.length - 1].props.onPress({ preventDefault() {}, defaultPrevented: false }));
};
const select = async (count: number) => {
  await press(people[0].name, 'onLongPress');
  for (const { name } of people.slice(1, count)) {
    await press(name);
  }
};
const confirm = (text: string) => {
  const buttons = alert.mock.calls.at(-1)?.[2] as AlertButton[];
  return act(async () => {
    await buttons.find(b => b.text === text)?.onPress?.();
  });
};
const lastToast = () => toast.mock.calls.at(-1)?.[0];

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(NativeDialerRole).isDefaultDialer.mockReturnValue(true);
  jest.spyOn(PermissionsAndroid, 'check').mockResolvedValue(true);
  jest.spyOn(PermissionsAndroid, 'requestMultiple').mockResolvedValue({} as never);
  jest.spyOn(Linking, 'getInitialURL').mockResolvedValue(null);
  jest.spyOn(Linking, 'addEventListener').mockImplementation((_, listener) => {
    return DeviceEventEmitter.addListener('test-url', listener);
  });
  openUrl = url => DeviceEventEmitter.emit('test-url', { url });
  toast = jest.spyOn(ToastAndroid, 'show').mockImplementation(() => undefined);
  alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
  contacts.list.mockResolvedValue(people);
  contacts.listPhones.mockResolvedValue(people.map(p => ({ contactId: p.id, number: `+90555000000${p.id}` })));
  contacts.getById.mockResolvedValue({ ...people[0], numbers: [{ number: '+905550000001', label: 'Mobile' }] });
  editor.getCard.mockResolvedValue(card());
  editor.accounts.mockResolvedValue([{ type: '', name: '' }]);
  editor.groups.mockResolvedValue([]);
});
afterEach(async () => act(async () => tree.unmount()));

describe('Çoklu seçim', () => {
  it('3 kişi onayla silinir', async () => {
    await openContacts();
    await select(3);
    await press('Delete');
    expect(editor.remove).not.toHaveBeenCalled();
    expect(alert.mock.calls[0][0]).toBe('Delete 3 contacts?');
    await confirm('Delete');
    expect(editor.remove).toHaveBeenCalledWith([1, 2, 3]);
    expect(find('New contact')).not.toHaveLength(0);
  });

  it('3 kişiden fazlası silinmez, uyarı gösterilir ve seçim kalır', async () => {
    await openContacts();
    await select(4);
    await press('Delete');
    expect(alert.mock.calls[0][0]).toBe('You can delete up to 3 contacts');
    expect(alert.mock.calls[0][1]).toContain('You selected 4');
    expect((alert.mock.calls[0][2] as AlertButton[]).map(b => b.text)).toEqual(['OK']);
    expect(editor.remove).not.toHaveBeenCalled();
    expect(find('New contact')).toHaveLength(0);
  });

  it('birleştirilir, paylaşılır; son seçim kalkınca biter', async () => {
    await openContacts();
    await select(1);
    expect(find('Merge')).toHaveLength(0);
    await press('Banu Demir');
    await press('Merge');
    await confirm('Merge');
    expect(editor.merge).toHaveBeenCalledWith([1, 2]);
    await select(2);
    await press('Share');
    expect(transfer.shareCards).toHaveBeenCalledWith([1, 2]);
    await select(1);
    await press('Ali Kaya');
    expect(find('New contact')).not.toHaveLength(0);
  });

  it('yazma izni yoksa silinmez', async () => {
    jest
      .spyOn(PermissionsAndroid, 'check')
      .mockImplementation(async p => p !== PermissionsAndroid.PERMISSIONS.WRITE_CONTACTS);
    await openContacts();
    await select(1);
    await press('Delete');
    await confirm('Delete');
    expect(editor.remove).not.toHaveBeenCalled();
    expect(lastToast()).toContain('Allow contacts access');
  });
});

describe('Ekleme ve düzenleme', () => {
  it('yeni kişi seçilen hesaba kaydedilir ve sayfası açılır', async () => {
    editor.accounts.mockResolvedValue([
      { type: '', name: '' },
      { type: 'com.google', name: 'test@example.com' },
    ]);
    await openContacts();
    await press('New contact');
    await press('Save to, Phone storage');
    await press('test@example.com');
    await press('Save');
    expect(editor.save).not.toHaveBeenCalled();
    expect(lastToast()).toBe('Enter a name, number, email or company');
    await type('Full name', 'Ece Su');
    await type('Phone', '0532');
    await type('Birthday', '05/12/1990');
    await press('Save');
    expect(editor.save).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 0,
        name: 'Ece Su',
        phones: [{ ids: [], value: '0532', type: 2, label: '', readOnly: false }],
        birthday: '1990-05-12',
        account: { type: 'com.google', name: 'test@example.com' },
      }),
    );
    expect(contacts.getById).toHaveBeenLastCalledWith(100);
    expect(JSON.parse(jest.mocked(NativeAppSettings.setString).mock.calls.at(-1)?.[1] ?? '{}').contactAccount).toEqual({
      type: 'com.google',
      name: 'test@example.com',
    });
  });

  it('kişi düzenlenir; kaydedilmeden çıkılırsa sorulur', async () => {
    await openContacts();
    await press('Ali Kaya');
    await press('Edit');
    await type('Note', 'Komşu');
    await press('Add email');
    await type('Email', 'ali@example.com');
    editor.save.mockRejectedValueOnce(new Error('x'));
    await press('Save');
    expect(lastToast()).toBe("Couldn't save the contact");
    expect(find('Note', 'onChangeText').at(-1)?.props.value).toBe('Komşu');
    await press('Save');
    expect(editor.save).toHaveBeenLastCalledWith(
      expect.objectContaining({
        id: 1,
        note: 'Komşu',
        emails: [expect.objectContaining({ value: 'ali@example.com' })],
      }),
    );
    expect(find('Save')).toHaveLength(0);
    expect(alert).not.toHaveBeenCalled();
  });

  it('fotoğraf seçilir', async () => {
    editor.pickPhoto.mockResolvedValueOnce('file:///cache/photo/a.jpg');
    await openContacts();
    await press('Ali Kaya');
    await press('Edit');
    await press('Add photo');
    await press('Choose from gallery');
    expect(editor.pickPhoto).toHaveBeenCalledWith(false);
    await press('Save');
    expect(editor.save).toHaveBeenCalledWith(expect.objectContaining({ photo: 'file:///cache/photo/a.jpg' }));
  });

  it('başka uygulamadan gelen numara var olan kişiye eklenir', async () => {
    await openContacts();
    await act(async () => openUrl('dialwise://attach?phone=0216'));
    await press('Ali Kaya');
    await press('Save');
    expect(editor.save.mock.calls[0][0].phones.map(p => p.value)).toEqual(['+905550000001', '0216']);
  });
});

describe('Kişi sayfası', () => {
  it('diğer bilgiler görünür ve açılır', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined as never);
    editor.getCard.mockResolvedValue(
      card({
        emails: [{ ids: [2], value: 'ali@example.com', type: 1, label: 'Home', readOnly: false }],
        websites: [{ ids: [3], value: 'example.com', type: 7, label: '', readOnly: false }],
        birthday: '1990-05-12',
        links: [{ id: 9, app: 'WhatsApp', label: 'Message +90 555' }],
      }),
    );
    await openContacts();
    await press('Ali Kaya');
    await press('Home, ali@example.com');
    expect(open).toHaveBeenLastCalledWith('mailto:ali%40example.com');
    await press('Website, example.com');
    expect(open).toHaveBeenLastCalledWith('https://example.com');
    await press('WhatsApp, Message +90 555');
    expect(editor.openLink).toHaveBeenCalledWith(9);
    expect(tree.root.findAll(n => n.props.accessibilityLabel === 'Birthday, 05/12/1990')).not.toHaveLength(0);
  });

  it('menüden zil sesi, kısayol, QR ve silme', async () => {
    editor.addShortcut.mockResolvedValueOnce(false);
    await openContacts();
    await press('Ali Kaya');
    const choose = async (label: string) => {
      await press('More options');
      await press(label);
    };
    await choose('Ringtone');
    expect(editor.pickRingtone).toHaveBeenCalledWith(1);
    await choose('Add to Home screen');
    expect(lastToast()).toContain("doesn't support");
    await choose('Delete contact');
    expect(alert.mock.calls[0][0]).toBe('Delete Ali Kaya?');
    await confirm('Delete');
    expect(editor.remove).toHaveBeenCalledWith([1]);
    await press('Ali Kaya');
    await choose('QR code');
    expect(tree.root.findAll(n => n.props.accessibilityLabel === 'QR code, Ali Kaya')).not.toHaveLength(0);
  });
});

describe('Gruplar ve tekrarlananlar', () => {
  it('grup oluşturulur, kişi eklenir ve çıkarılır', async () => {
    editor.groups.mockResolvedValue([{ title: 'Aile', members: [1] }]);
    await openContacts();
    await press('More options');
    await press('Groups');
    await type('New group name', ' İş ');
    await press('Create');
    expect(editor.createGroup).toHaveBeenCalledWith('İş');
    await press('Aile');
    await press('Remove from group, Ali Kaya');
    expect(editor.setGroupMember).toHaveBeenLastCalledWith('Aile', [1], false);
    await press('Add contact');
    await press('Banu Demir');
    expect(editor.setGroupMember).toHaveBeenLastCalledWith('Aile', [2], true);
  });

  it('aynı numaralı kişiler bulunur, onayla birleşir', async () => {
    contacts.listPhones.mockResolvedValue([
      { contactId: 1, number: '05320000001' },
      { contactId: 3, number: '+905320000001' },
    ]);
    await openContacts();
    await press('More options');
    await press('Duplicate contacts');
    await press('Merge, Ali Kaya');
    expect(editor.merge).not.toHaveBeenCalled();
    await confirm('Merge');
    expect(editor.merge).toHaveBeenCalledWith([1, 3]);
  });
});

describe('İçe aktarma', () => {
  const openBackup = async () => {
    await openContacts();
    for (const label of ['More options', 'Settings', 'Backup and transfer']) {
      await press(label);
    }
  };
  it('kaç kişi olduğu sorulur, onaylanınca eklenir', async () => {
    transfer.findInFile.mockResolvedValueOnce(5);
    transfer.importFound.mockResolvedValueOnce(5);
    await openBackup();
    await press('Import contacts');
    expect(alert.mock.calls[0][0]).toBe('Add 5 new contacts?');
    expect(transfer.importFound).not.toHaveBeenCalled();
    await confirm('Add');
    expect(transfer.importFound).toHaveBeenCalledWith('', '');
    expect(lastToast()).toBe('Contacts added: 5');
  });
  it('SIM okunamazsa veya yeni kişi yoksa söylenir', async () => {
    await openBackup();
    await press('Import from SIM card');
    expect(lastToast()).toBe('No new contacts to add');
    transfer.findInSim.mockRejectedValueOnce(new Error('x'));
    await press('Import from SIM card');
    expect(lastToast()).toBe("Couldn't read the SIM card");
    expect(alert).not.toHaveBeenCalled();
  });
});

it('başka uygulamaya seçilen numara verilir', async () => {
  contacts.listPhones.mockResolvedValue([
    { contactId: 1, number: '111' },
    { contactId: 1, number: '222' },
  ]);
  await act(async () => {
    tree = ReactTestRenderer.create(<PickContactRoot phone />);
  });
  expect(find('Banu Demir')).toHaveLength(0);
  await press('Ali Kaya');
  await press('222');
  expect(editor.finishPick).toHaveBeenLastCalledWith(1, '222');
  await press('Close');
  expect(editor.finishPick).toHaveBeenLastCalledWith(0, '');
});
