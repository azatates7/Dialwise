// Kişi formunun mantığı. React bağımlılığı yok: Jest'te doğrudan test edilir.
import type { Prefill } from '../../app/navigation';
import type { Lang } from '../../i18n/format';
import type { ContactAccount, ContactCard, ContactField, ContactForm } from '../../native/ContactEditor';

export type FieldRow = Omit<ContactField, 'readOnly'> & { key: string };
export type FieldList = 'phones' | 'emails' | 'addresses' | 'websites';

export type FormState = Record<FieldList, FieldRow[]> & {
  name: string;
  company: string;
  title: string;
  /** Kullanıcının yazdığı biçimde: "12.05.1990". */
  birthday: string;
  note: string;
  /** '': değişmedi | 'remove' | yeni fotoğrafın adresi. */
  photo: string;
  removed: number[];
};

/** Yeni satırın türü: numara için cep, diğerleri için "Diğer" veya ev. */
const DEFAULT_TYPES: Record<FieldList, number> = { phones: 2, emails: 1, addresses: 1, websites: 7 };

let nextKey = 0;
export const emptyRow = (list: FieldList, value = ''): FieldRow => ({
  key: `new-${nextKey++}`,
  ids: [],
  value,
  type: DEFAULT_TYPES[list],
  label: '',
});

/** Kişiyi ve başka yerden gelen bilgileri forma yazar. Başka uygulamaların satırları değiştirilemez, gösterilmez. */
export function toForm(card: ContactCard | null, prefill: Prefill, lang: Lang): FormState {
  const rows = (list: FieldList, extra?: string): FieldRow[] => {
    const all = card?.[list] ?? [];
    const own = all.filter(f => !f.readOnly).map(({ readOnly: _, ...f }) => ({ ...f, key: String(f.ids[0]) }));
    const known = extra ? all.some(f => same(f.value, extra)) : true;
    return known ? own : [...own, emptyRow(list, extra)];
  };
  const phones = rows('phones', prefill.phone);
  return {
    name: card?.name || prefill.name || '',
    phones: phones.length > 0 ? phones : [emptyRow('phones')],
    emails: rows('emails', prefill.email),
    addresses: rows('addresses', prefill.address),
    websites: rows('websites'),
    company: card?.company || prefill.company || '',
    title: card?.title || prefill.title || '',
    birthday: birthdayToInput(card?.birthday ?? '', lang),
    note: [card?.note, prefill.note].filter(Boolean).join('\n'),
    photo: '',
    removed: [],
  };
}

const same = (a: string, b: string) => a.replace(/[\s()-]/g, '') === b.replace(/[\s()-]/g, '');

export function removeRow(form: FormState, list: FieldList, row: FieldRow): FormState {
  return { ...form, [list]: form[list].filter(r => r.key !== row.key), removed: [...form.removed, ...row.ids] };
}

export type FormError = 'contacts.needName' | 'contacts.badBirthday';

/** Kaydedilecek form veya eksik bilgi. İçi boşaltılan satır silinmiş sayılır. */
export function toSave(form: FormState, id: number, account: ContactAccount, lang: Lang): ContactForm | FormError {
  const birthday = parseBirthday(form.birthday, lang);
  if (birthday === null) {
    return 'contacts.badBirthday';
  }
  const lists: FieldList[] = ['phones', 'emails', 'addresses', 'websites'];
  const filled = (list: FieldList) =>
    form[list]
      .filter(r => r.value.trim() !== '')
      .map(({ key: _, ...r }) => ({ ...r, value: r.value.trim(), readOnly: false }));
  const cleared = lists.flatMap(list => form[list].filter(r => r.value.trim() === '').flatMap(r => r.ids));
  const saved = {
    id,
    name: form.name.trim(),
    phones: filled('phones'),
    emails: filled('emails'),
    addresses: filled('addresses'),
    websites: filled('websites'),
    removed: [...form.removed, ...cleared],
    company: form.company.trim(),
    title: form.title.trim(),
    birthday,
    note: form.note.trim(),
    photo: form.photo,
    account,
  };
  const named = saved.name || saved.phones.length > 0 || saved.emails.length > 0 || saved.company;
  return named ? saved : 'contacts.needName';
}

const twoDigits = (n: number) => String(n).padStart(2, '0');

/** "1990-05-12" → "12.05.1990" (TR), "05/12/1990" (EN). Yıl yoksa yazılmaz. */
export function birthdayToInput(birthday: string, lang: Lang): string {
  const match = /^(\d{4}|-)-(\d{2})-(\d{2})$/.exec(birthday);
  if (!match) {
    return '';
  }
  const [, year, month, day] = match;
  const parts = lang === 'tr' ? [day, month] : [month, day];
  return [...parts, ...(year === '-' ? [] : [year])].join(lang === 'tr' ? '.' : '/');
}

/** birthdayToInput'un tersi. Boşsa '', geçersizse null. */
export function parseBirthday(text: string, lang: Lang): string | null {
  if (text.trim() === '') {
    return '';
  }
  const parts = text.trim().split(/[./\s-]+/);
  if (parts.length < 2 || parts.length > 3 || !parts.every(p => /^\d+$/.test(p))) {
    return null;
  }
  const [day, month] = (lang === 'tr' ? parts : [parts[1], parts[0]]).map(Number);
  const year = parts[2];
  if (year !== undefined && !/^(19|20)\d{2}$/.test(year)) {
    return null;
  }
  // Yıl yoksa 29 Şubat da geçerlidir.
  const date = new Date(Number(year ?? 2000), month - 1, day);
  if (date.getMonth() !== month - 1 || date.getDate() !== day) {
    return null;
  }
  return `${year ?? '-'}-${twoDigits(month)}-${twoDigits(day)}`;
}
