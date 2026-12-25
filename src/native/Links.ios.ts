import NativeDevice from '../specs/NativeDevice';
import type { Links as Shared } from './Links';

// Adresler dokunulan bildirimlerden gelir (Notifications.swift). Birden çok ekran dinler; adres native'den bir kez alınır.
const handlers = new Set<(url: string) => void>();
let initial: string | null | undefined;
let started = false;

function start() {
  if (!started) {
    started = true;
    NativeDevice.onLink(() => {
      const url = NativeDevice.takeLink();
      if (url) {
        handlers.forEach(handler => handler(url));
      }
    });
    initial = NativeDevice.takeLink() || null;
  }
}

export const Links: typeof Shared = {
  getInitial: async () => {
    start();
    return initial ?? null;
  },
  onUrl: handler => {
    start();
    handlers.add(handler);
    return { remove: () => handlers.delete(handler) };
  },
};
