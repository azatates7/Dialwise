import type { CodegenTypes, TurboModule } from 'react-native';
import { TurboModuleRegistry } from 'react-native';

export type Page = { limit: number; offset: number };

export type Contact = {
  id: number;
  name: string;
  starred: boolean;
  /** Küçük fotoğrafın content:// adresi. Yoksa boş. */
  photo: string;
};

/** Rehberdeki bir numara; T9 ve arama için. */
export type ContactPhone = {
  contactId: number;
  number: string;
  /** Sistemin dilinde: "Cep", "İş"… */
  label?: string;
};

export type LabeledNumber = {
  number: string;
  /** Sistemin dilinde: "Cep", "İş"… */
  label: string;
};

export type ContactDetail = {
  id: number;
  name: string;
  starred: boolean;
  photo: string;
  numbers: ReadonlyArray<LabeledNumber>;
};

export interface Spec extends TurboModule {
  /** Dile göre alfabetik sıralı kişiler. */
  list(page: Page): Promise<ReadonlyArray<Contact>>;
  listPhones(page: Page): Promise<ReadonlyArray<ContactPhone>>;
  getById(id: number): Promise<ContactDetail | null>;
  /** Numaranın kayıtlı olduğu kişi. Kayıtlı değilse 0. */
  findByNumber(number: string): Promise<number>;
  /** Kalıcı kişi anahtarının güncel id'si; kişi silinmişse 0. */
  idOfKey(key: string): Promise<number>;
  /** Favori yıldızını rehberde değiştirir. WRITE_CONTACTS izni gerekir. */
  setStarred(id: number, starred: boolean): Promise<void>;

  readonly onContactsChanged: CodegenTypes.EventEmitter<void>;
}

export default TurboModuleRegistry.getEnforcing<Spec>('Contacts');
