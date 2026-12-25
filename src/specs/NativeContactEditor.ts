import type { TurboModule } from 'react-native';
import { TurboModuleRegistry } from 'react-native';

export type ContactAccount = {
  /** Boşsa telefonun varsayılan yeri. */
  type: string;
  name: string;
};

export type FieldType = { type: number; label: string };

/** Numara, e-posta, adres veya web sitesi satırı. */
export type ContactField = {
  /** Rehberdeki satırlar; aynı değer birden çok hesapta olabilir. Yeni satırda boş. */
  ids: ReadonlyArray<number>;
  value: string;
  type: number;
  /** Okurken sistemin dilinde: "Cep"; kaydederken yalnızca özel türün (0) adı kullanılır. */
  label: string;
  /** Başka bir uygulamanın eklediği satır. */
  readOnly: boolean;
};

/** Kişinin başka uygulamalardaki karşılığı: "WhatsApp", "+90… numarasına mesaj gönder". */
export type ContactLink = { id: number; app: string; label: string };

export type ContactCard = {
  id: number;
  name: string;
  photo: string;
  starred: boolean;
  phones: ReadonlyArray<ContactField>;
  emails: ReadonlyArray<ContactField>;
  addresses: ReadonlyArray<ContactField>;
  websites: ReadonlyArray<ContactField>;
  company: string;
  title: string;
  /** "1990-05-12" veya yılı yoksa "--05-12". */
  birthday: string;
  note: string;
  groups: ReadonlyArray<string>;
  /** Kişiye özel zil sesinin adı; yoksa boş. */
  ringtone: string;
  /** Kayıtlı olduğu yerler: hesap adları; telefon için boş metin. */
  accounts: ReadonlyArray<string>;
  links: ReadonlyArray<ContactLink>;
};

export type ContactForm = {
  /** 0: yeni kişi. */
  id: number;
  name: string;
  phones: ReadonlyArray<ContactField>;
  emails: ReadonlyArray<ContactField>;
  addresses: ReadonlyArray<ContactField>;
  websites: ReadonlyArray<ContactField>;
  /** Kullanıcının sildiği satırların id'leri. */
  removed: ReadonlyArray<number>;
  company: string;
  title: string;
  birthday: string;
  note: string;
  /** '': değişmedi | 'remove': kaldır | pickPhoto'nun verdiği adres. */
  photo: string;
  /** Yalnızca yeni kişide. */
  account: ContactAccount;
};

export type ContactGroup = { title: string; members: ReadonlyArray<number> };

/** Rehbere yazan her şey. WRITE_CONTACTS izni gerekir. */
export interface Spec extends TurboModule {
  getCard(id: number): Promise<ContactCard | null>;
  /** kind: 'phone' | 'email' | 'address' */
  fieldTypes(kind: string): ReadonlyArray<FieldType>;
  /** İlki telefonun varsayılan yeridir (type boş; adı biliniyorsa name dolu). */
  accounts(): Promise<ReadonlyArray<ContactAccount>>;
  /** Kişinin id'si. */
  save(form: ContactForm): Promise<number>;
  /** En çok 3 kişi. Silinen kişi sayısı. */
  remove(ids: ReadonlyArray<number>): Promise<number>;
  /** Birleşen kişinin id'si. */
  merge(ids: ReadonlyArray<number>): Promise<number>;

  /** Galeriden veya kameradan kare fotoğraf. Vazgeçilirse boş. */
  pickPhoto(camera: boolean): Promise<string>;
  /** Kişinin zil sesini seçtirir. Vazgeçilirse false. */
  pickRingtone(id: number): Promise<boolean>;
  /** Ana ekrana kişi kısayolu. Ana ekran desteklemiyorsa false. */
  addShortcut(id: number): Promise<boolean>;
  openLink(id: number): Promise<void>;

  groups(): Promise<ReadonlyArray<ContactGroup>>;
  createGroup(title: string): Promise<void>;
  renameGroup(title: string, next: string): Promise<void>;
  deleteGroup(title: string): Promise<void>;
  setGroupMember(title: string, ids: ReadonlyArray<number>, member: boolean): Promise<void>;

  /** Doğum günü bildirimi ayarı değişince çağrılır. */
  updateBirthdayAlarm(): void;
  /** "Kişi seç" isteyen uygulamaya cevap. id 0: vazgeçildi. */
  finishPick(id: number, number: string): void;
}

export default TurboModuleRegistry.getEnforcing<Spec>('ContactEditor');
