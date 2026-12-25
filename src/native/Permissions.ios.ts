import { Linking } from 'react-native';
import NativeDevice from '../specs/NativeDevice';
import type * as Shared from './Permissions';

const granted = () => NativeDevice.contactsPermission() === 'granted';

/** Sistem izni bir kez sorar; daha önce reddedildiyse iPhone'un Ayarlar'ı açılır. */
async function requestContacts(): Promise<boolean> {
  if (NativeDevice.contactsPermission() === 'denied') {
    await Linking.openSettings();
    return false;
  }
  return granted() || NativeDevice.requestContacts();
}

/** Açılışta yalnızca rehber izni istenir; bildirim izni ilk hatırlatmada, kamera ilk fotoğrafta sorulur. */
export const requestCallPermissions: typeof Shared.requestCallPermissions = async () =>
  NativeDevice.contactsPermission() === 'undetermined' ? NativeDevice.requestContacts() : granted();

export const hasContactsPermission: typeof Shared.hasContactsPermission = async () => granted();
export const requestContactsPermission: typeof Shared.requestContactsPermission = async () => {
  await requestContacts();
};
export const requestContactsEditPermission: typeof Shared.requestContactsEditPermission = requestContacts;

// iPhone'da arama geçmişi ve kayıt yok.
export const hasCallLogPermission: typeof Shared.hasCallLogPermission = async () => false;
export const requestCallLogPermission: typeof Shared.requestCallLogPermission = async () => undefined;
export const requestCallLogEditPermission: typeof Shared.requestCallLogEditPermission = async () => undefined;
export const hasMicrophonePermission: typeof Shared.hasMicrophonePermission = async () => false;
export const requestMicrophonePermission: typeof Shared.requestMicrophonePermission = async () => false;
