import { useSyncExternalStore } from 'react';
import NativeAppSettings from '../specs/NativeAppSettings';

/** Kapalı / tüm aramalar / seçili kişiler / rehberde olmayan numaralar. Native tarafta AutoRecord.kt okur. */
export type AutoRecordMode = 'off' | 'all' | 'selected' | 'unknown';

/** 'system': sistem dili Türkçe ise Türkçe, değilse İngilizce. */
export type LanguageSetting = 'system' | 'tr' | 'en';

export type Settings = {
  /** Native tarafta AppLanguage.kt da okur. */
  language: LanguageSetting;
  /** Aramalarda kullanılacak SIM'in hesap id'si. null: çift SIM'de her aramada sorulur. */
  defaultSim: string | null;
  keypadTones: boolean;
  swipeActions: boolean;
  /** Varsayılan kapalı; yalnızca kullanıcı açarsa aramalar kendiliğinden kaydedilir. */
  autoRecord: AutoRecordMode;
  /** Bu kadar günden eski kayıtlar silinir. 0: silinmez. */
  deleteAfterDays: number;
};

const KEY = 'settings';
const DEFAULTS: Settings = {
  language: 'system',
  defaultSim: null,
  keypadTones: true,
  swipeActions: true,
  autoRecord: 'off',
  deleteAfterDays: 0,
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
