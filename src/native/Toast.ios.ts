import NativeDevice from '../specs/NativeDevice';
import type { Toast as Shared } from './Toast';

/** iOS'ta hazır karşılığı yok; Toast.swift çizer ve VoiceOver'a okutur. */
export const Toast: typeof Shared = {
  SHORT: 2,
  LONG: 3.5,
  show: (text, seconds) => NativeDevice.showToast(text, seconds),
};
