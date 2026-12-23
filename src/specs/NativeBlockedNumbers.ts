import type { TurboModule } from 'react-native';
import { TurboModuleRegistry } from 'react-native';

export type BlockedNumber = {
  number: string;
  /** Rehberdeki adı. Kayıtlı değilse boş. */
  name: string;
};

/** Hepsi, uygulama varsayılan telefon uygulaması değilse E_NOT_DEFAULT ile reddedilir. */
export interface Spec extends TurboModule {
  /** Sistemin engelleme listesi, en son eklenen başta. */
  list(): Promise<ReadonlyArray<BlockedNumber>>;
  /** Verilen numaralardan engelli olanlar. 0555… ile +90555… aynı numara sayılır. */
  filterBlocked(numbers: ReadonlyArray<string>): Promise<ReadonlyArray<string>>;
  /** Numara zaten engelliyse false. Acil numaralar E_EMERGENCY ile reddedilir. */
  block(number: string): Promise<boolean>;
  unblock(number: string): Promise<void>;
}

export default TurboModuleRegistry.getEnforcing<Spec>('BlockedNumbers');
