import React from 'react';
import { Linking, PermissionsAndroid, Share, ToastAndroid } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';
import App from '../App';
import NativeContacts from '../src/specs/NativeContacts';
import NativeDialerRole from '../src/specs/NativeDialerRole';
import NativeTransfer from '../src/specs/NativeTransfer';

const contacts = jest.mocked(NativeContacts);
const transfer = jest.mocked(NativeTransfer);
const ali = { id: 1, name: 'Ali Kaya', starred: false, photo: '' };

let tree: ReactTestRenderer.ReactTestRenderer;
let toast: jest.SpyInstance;
let share: jest.SpyInstance;

const find = (label: string) =>
  tree.root.findAll(n => n.props.accessibilityLabel === label && typeof n.props.onPress === 'function');
// Dönen söz beklenmez: seçim penceresi açılınca iş, pencerede seçim yapılana kadar sürer.
const press = (label: string) =>
  act(async () => {
    find(label)[0].props.onPress();
  });
const open = async (...labels: string[]) => {
  await act(async () => {
    tree = ReactTestRenderer.create(<App />);
  });
  for (const label of labels) {
    await press(label);
  }
};
const numbers = (...list: string[]) =>
  contacts.getById.mockResolvedValue({ ...ali, numbers: list.map(number => ({ number, label: 'Mobile' })) });

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(NativeDialerRole).isDefaultDialer.mockReturnValue(true);
  jest.spyOn(PermissionsAndroid, 'check').mockResolvedValue(true);
  jest.spyOn(PermissionsAndroid, 'request').mockResolvedValue('granted');
  jest.spyOn(PermissionsAndroid, 'requestMultiple').mockResolvedValue({} as never);
  jest.spyOn(Linking, 'getInitialURL').mockResolvedValue(null);
  toast = jest.spyOn(ToastAndroid, 'show').mockImplementation(() => undefined);
  share = jest.spyOn(Share, 'share').mockResolvedValue({ action: 'sharedAction', activityType: undefined });
  contacts.list.mockResolvedValue([ali]);
  contacts.listPhones.mockResolvedValue([{ contactId: 1, number: '+905550000001' }]);
  numbers('+905550000001');
});
afterEach(async () => act(async () => tree.unmount()));

const lastToast = () => toast.mock.calls.at(-1)?.[0];

describe('Yedekleme ve aktarma', () => {
  it('not yedeğinin sonucunu bildirir; vazgeçilince susar', async () => {
    await open('More options', 'Settings', 'Backup and transfer');
    transfer.exportNotes.mockResolvedValueOnce(-1);
    await press('Back up notes');
    expect(toast).not.toHaveBeenCalled();
    transfer.exportNotes.mockResolvedValueOnce(3);
    await press('Back up notes');
    expect(lastToast()).toBe('Notes saved: 3');
    transfer.exportNotes.mockResolvedValueOnce(0);
    await press('Back up notes');
    expect(lastToast()).toBe('No notes to back up');
  });

  it('geri yüklemede yeni not yoksa veya dosya yanlışsa söyler', async () => {
    await open('More options', 'Settings', 'Backup and transfer');
    transfer.importNotes.mockResolvedValueOnce(0);
    await press('Restore notes');
    expect(lastToast()).toContain('Nothing to add');
    transfer.importNotes.mockRejectedValueOnce(new Error('Not a notes backup'));
    await press('Restore notes');
    expect(lastToast()).toContain("Couldn't restore");
  });

  it('rehber isimlerle veya yalnızca numara olarak dışa aktarılır', async () => {
    await open('More options', 'Settings', 'Backup and transfer', 'Export contacts');
    transfer.exportContacts.mockResolvedValueOnce(12);
    await press('All details (.vcf)');
    expect(transfer.exportContacts).toHaveBeenLastCalledWith('vcf');
    expect(lastToast()).toBe('Contacts saved: 12');
    await press('Export contacts');
    transfer.exportContacts.mockResolvedValueOnce(15);
    await press('Numbers only (.txt)');
    expect(transfer.exportContacts).toHaveBeenLastCalledWith('txt');
    expect(lastToast()).toBe('Numbers saved: 15');
  });

  it('format seçilmezse dışa aktarılmaz; bozuk .vcf uyarı verir', async () => {
    await open('More options', 'Settings', 'Backup and transfer', 'Export contacts', 'Cancel');
    expect(transfer.exportContacts).not.toHaveBeenCalled();
    transfer.findInFile.mockRejectedValueOnce(new Error('Not a vCard file'));
    await press('Import contacts');
    expect(lastToast()).toContain('.vcf');
  });
});

describe('Numara paylaşma', () => {
  const openContact = async () => {
    await open();
    const tab = tree.root.findAll(
      n => typeof n.props.onPress === 'function' && n.findAll(c => c.props.children === 'Contacts').length > 0,
    );
    await act(async () => tab[tab.length - 1].props.onPress({ preventDefault() {}, defaultPrevented: false }));
    await press('Ali Kaya');
  };

  it('isimle, yalnızca numara veya kart olarak paylaşılır', async () => {
    await openContact();
    await press('Share');
    await press('Name and number');
    expect(share).toHaveBeenLastCalledWith({ message: 'Ali Kaya\n+905550000001' });
    await press('Share');
    await press('Number only');
    expect(share).toHaveBeenLastCalledWith({ message: '+905550000001' });
    await press('Share');
    await press('Contact card (.vcf)');
    expect(transfer.shareCards).toHaveBeenCalledWith([1]);
    expect(share).toHaveBeenCalledTimes(2);
  });

  it('birden çok numara varsa hangisi olduğu sorulur; numara yoksa düğme görünmez', async () => {
    numbers('+905550000001', '+905550000002');
    await openContact();
    await press('Share');
    await press('Number only');
    expect(share).not.toHaveBeenCalled();
    await press('+905550000002');
    expect(share).toHaveBeenCalledWith({ message: '+905550000002' });
    await act(async () => tree.unmount());
    numbers();
    await openContact();
    expect(find('Share')).toHaveLength(0);
  });
});
