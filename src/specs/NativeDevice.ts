import type { CodegenTypes, TurboModule } from 'react-native';
import { TurboModuleRegistry } from 'react-native';

/** Yalnızca iPhone: Android'de React Native'in veya CallControl'ün yaptığı işlerin iOS karşılığı (Device.swift). */
export interface Spec extends TurboModule {
  /** 'granted' | 'denied' | 'undetermined' */
  contactsPermission(): string;
  /** Sistem yalnızca ilk seferde sorar. İzin varsa true. */
  requestContacts(): Promise<boolean>;
  showToast(text: string, seconds: number): void;
  /** Tuş sesi. Telefon sessizdeyken çalmaz. */
  playKeyTone(key: string): void;
  /** Birden çok kişiye mesaj ekranı. Bu cihaz mesaj gönderemiyorsa hata verir. */
  composeMessage(numbers: ReadonlyArray<string>): Promise<void>;
  /** Dokunulan bildirimin adresi; bir kez verilir. Yoksa boş. */
  takeLink(): string;

  readonly onLink: CodegenTypes.EventEmitter<void>;
}

export default TurboModuleRegistry.getEnforcing<Spec>('Device');
