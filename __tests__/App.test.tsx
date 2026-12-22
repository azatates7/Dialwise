import React from 'react';
import { Linking, PermissionsAndroid, Text, TextInput } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';
import App from '../App';
import NativeAppSettings from '../src/specs/NativeAppSettings';
import NativeCallControl from '../src/specs/NativeCallControl';
import NativeContacts from '../src/specs/NativeContacts';
import NativeDialerRole from '../src/specs/NativeDialerRole';
import { updateSettings } from '../src/store/settings';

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

it('Ayarlar menüden açılır ve seçim kaydedilir', async () => {
  await render();
  await press('More options');
  await press('Settings');
  await press('Keypad tones');
  expect(NativeAppSettings.setString).toHaveBeenLastCalledWith('settings', expect.stringContaining('"keypadTones":false'));
});
