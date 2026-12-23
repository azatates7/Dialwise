import { useSyncExternalStore } from 'react';
import NativeAppSettings from '../specs/NativeAppSettings';

/** Kapalı / tüm aramalar / seçili kişiler / rehberde olmayan numaralar. Native tarafta AutoRecord.kt okur. */
export type AutoRecordMode = 'off' | 'all' | 'selected' | 'unknown';

/** 'system': sistem dili Türkçe ise Türkçe, değilse İngilizce. */
export type LanguageSetting = 'system' | 'tr' | 'en';

/** Hızlı arama: tuş (2–9) → numara. */
export type SpeedDial = Record<string, { name: string; number: string }>;

export type Settings = {
  /** Native tarafta AppLanguage.kt da okur. */
  language: LanguageSetting;
  /** Aramalarda kullanılacak SIM'in hesap id'si. null: çift SIM'de her aramada sorulur. */
  defaultSim: string | null;
  keypadTones: boolean;
  swipeActions: boolean;
  /** Görüşme sesi Bluetooth'a verilmez; telefonun Bluetooth'u açık kalır. CallManager.kt okur. */
  avoidBluetooth: boolean;
  /** Kişiler'in başında en çok görüşülenler. */
  frequentContacts: boolean;
  /** Çalarken yüz üstü çevirince zil susar. FlipToSilence.kt okur. */
  flipToSilence: boolean;
  /** Gelen aramada kişinin notu telefon kilitliyken de görünür. */
  noteOnLockScreen: boolean;
  /** Karşı hat meşgulse yeniden arar. Redial.kt okur. */
  redial: boolean;
  redialCount: number;
  /** Saniye. */
  redialInterval: number;
  /** Varsayılan kapalı; yalnızca kullanıcı açarsa aramalar kendiliğinden kaydedilir. */
  autoRecord: AutoRecordMode;
  /** Bu kadar günden eski kayıtlar silinir. 0: silinmez. */
  deleteAfterDays: number;
  speedDial: SpeedDial;
  /** Mesajla reddetme metinleri. null: seçili dildeki hazır mesajlar. */
  rejectMessages: string[] | null;
  /** Reddedilip 30 dakika içinde yeniden görüşülmeyen aramaları hatırlatır. FollowUps.kt okur. */
  rejectedReminder: boolean;
  /** Görüşme bitince not ve hatırlatma ekranı. FollowUps.kt okur. */
  afterCallNote: boolean;
};

const KEY = 'settings';
const DEFAULTS: Settings = {
  language: 'system',
  defaultSim: null,
  keypadTones: true,
  swipeActions: true,
  avoidBluetooth: false,
  frequentContacts: false,
  flipToSilence: false,
  noteOnLockScreen: false,
  redial: false,
  redialCount: 3,
  redialInterval: 30,
  autoRecord: 'off',
  deleteAfterDays: 0,
  speedDial: {},
  rejectMessages: null,
  rejectedReminder: true,
  afterCallNote: true,
};

let cache: Settings | null = null;
const listeners = new Set<() => void>();

export function getSettings(): Settings {
  if (!cache) {
    try {
      cache = { ...DEFAULTS, ...JSON.parse(NativeAppSettings.getString(KEY) ?? '{}') };
    } catch {
      cache = DEFAULTS;
    }
  }
  return cache as Settings;
}

export function updateSettings(change: Partial<Settings>): void {
  cache = { ...getSettings(), ...change };
  NativeAppSettings.setString(KEY, JSON.stringify(cache));
  listeners.forEach(l => l());
}

export const appVersion = (): string => NativeAppSettings.getVersion();

export function useSettings(): Settings {
  return useSyncExternalStore(listener => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }, getSettings);
}
