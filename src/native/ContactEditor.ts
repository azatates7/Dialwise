import NativeContactEditor from '../specs/NativeContactEditor';
import type { ContactAccount, ContactForm } from '../specs/NativeContactEditor';

export type {
  ContactAccount,
  ContactCard,
  ContactField,
  ContactForm,
  ContactGroup,
  ContactLink,
  FieldType,
} from '../specs/NativeContactEditor';

/** Tek seferde silinebilecek kişi sayısı: yanlışlıkla toplu silmeyi önler. ContactWriter.kt de denetler. */
export const MAX_DELETE = 3;
/** Tek seferde birleştirilebilecek kişi sayısı. */
export const MAX_MERGE = 10;

export type FieldKind = 'phone' | 'email' | 'address';

export const ContactEditor = {
  getCard: (id: number) => NativeContactEditor.getCard(id),
  fieldTypes: (kind: FieldKind) => NativeContactEditor.fieldTypes(kind),
  accounts: async (): Promise<ContactAccount[]> => [...(await NativeContactEditor.accounts())],
  save: (form: ContactForm) => NativeContactEditor.save(form),
  remove: (ids: readonly number[]) => NativeContactEditor.remove(ids),
  merge: (ids: readonly number[]) => NativeContactEditor.merge(ids),
  pickPhoto: (from: 'camera' | 'gallery') => NativeContactEditor.pickPhoto(from === 'camera'),
  pickRingtone: (id: number) => NativeContactEditor.pickRingtone(id),
  addShortcut: (id: number) => NativeContactEditor.addShortcut(id),
  openLink: (id: number) => NativeContactEditor.openLink(id),
  groups: async () => [...(await NativeContactEditor.groups())],
  createGroup: (title: string) => NativeContactEditor.createGroup(title),
  renameGroup: (title: string, next: string) => NativeContactEditor.renameGroup(title, next),
  deleteGroup: (title: string) => NativeContactEditor.deleteGroup(title),
  setGroupMember: (title: string, ids: readonly number[], member: boolean) =>
    NativeContactEditor.setGroupMember(title, ids, member),
  updateBirthdayAlarm: () => NativeContactEditor.updateBirthdayAlarm(),
  finishPick: (id: number, number: string) => NativeContactEditor.finishPick(id, number),
};
