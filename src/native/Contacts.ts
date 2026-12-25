import NativeContacts from '../specs/NativeContacts';
import type { Contact, ContactDetail, ContactPhone, LabeledNumber, Page } from '../specs/NativeContacts';

export type { Contact, ContactDetail, ContactPhone, LabeledNumber };

const PAGE_SIZE = 500;

async function readAll<T>(read: (page: Page) => Promise<ReadonlyArray<T>>): Promise<T[]> {
  const all: T[] = [];
  for (;;) {
    const page = await read({ limit: PAGE_SIZE, offset: all.length });
    all.push(...page);
    if (page.length < PAGE_SIZE) {
      return all;
    }
  }
}

export const Contacts = {
  /** Tüm kişiler, dile göre alfabetik. Native'den sayfa sayfa okunur. */
  listAll: () => readAll<Contact>(page => NativeContacts.list(page)),
  listAllPhones: () => readAll<ContactPhone>(page => NativeContacts.listPhones(page)),
  getById: (id: number) => NativeContacts.getById(id),
  /** Numaranın kayıtlı olduğu kişinin id'si; kayıtlı değilse 0. */
  findByNumber: (number: string) => NativeContacts.findByNumber(number),
  /** Ana ekran kısayolundaki kalıcı anahtardan kişi id'si; kişi silinmişse 0. */
  idOfKey: (key: string) => NativeContacts.idOfKey(key),
  setStarred: (id: number, starred: boolean) => NativeContacts.setStarred(id, starred),
  onChanged: (handler: () => void) => NativeContacts.onContactsChanged(handler),
};
