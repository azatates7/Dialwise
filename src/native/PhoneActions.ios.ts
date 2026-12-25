import { Linking } from 'react-native';
import NativeDevice from '../specs/NativeDevice';
import type * as Shared from './PhoneActions';

/** Adreste yalnızca aranabilir karakterler kalır; "#" adresin sonunu başlattığı için kodlanır. */
const dialable = (number: string) => number.replace(/[^\d+*#,;]/g, '').replace(/#/g, '%23');

/** Aramayı iPhone'un kendisi yapar; önce onay sorar. */
export const startCall: typeof Shared.startCall = async number => {
  await Linking.openURL(`tel:${dialable(number)}`);
};

export const startVoicemail: typeof Shared.startVoicemail = async () => false;

/** sms: adresi tek numara alır; birden çok kişi için mesaj ekranı açılır. */
export const openMessage: typeof Shared.openMessage = async (...numbers) => {
  if (numbers.length > 1) {
    await NativeDevice.composeMessage(numbers);
  } else {
    await Linking.openURL(`sms:${dialable(numbers[0])}`);
  }
};
