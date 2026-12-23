// Kişi listesinin satır, indeks ve arama mantığı. React bağımlılığı yok: Jest'te doğrudan test edilir.
import { alphabet, foldTurkish, indexLetter, Lang } from '../../i18n/format';
import type { Contact, ContactPhone } from '../../native/Contacts';

export type ContactListRow =
  | { type: 'header'; key: string; title: string }
  | { type: 'contact'; key: string; contact: Contact };

/** Satırlar ve her indeks harfinin ilk satırı. Kişiler alfabetik sıralı gelmelidir. */
export function buildRows(contacts: readonly Contact[], lang: Lang, favoritesTitle: string) {
  const rows: ContactListRow[] = [];
  const letterRows = new Map<string, number>();

  const starred = contacts.filter(c => c.starred);
  if (starred.length > 0) {
    rows.push({ type: 'header', key: 'favorites', title: favoritesTitle });
    starred.forEach(contact => rows.push({ type: 'contact', key: `fav-${contact.id}`, contact }));
  }

  const groups = new Map<string, Contact[]>();
  for (const contact of contacts) {
    const letter = indexLetter(contact.name, lang);
    const group = groups.get(letter);
    if (group) {
      group.push(contact);
    } else {
      groups.set(letter, [contact]);
    }
  }
  // Rakam ve sembolle başlayanlar en sonda.
  for (const letter of [...alphabet(lang), '#']) {
    const group = groups.get(letter);
    if (group) {
      letterRows.set(letter, rows.length);
      rows.push({ type: 'header', key: `letter-${letter}`, title: letter });
      group.forEach(contact => rows.push({ type: 'contact', key: String(contact.id), contact }));
    }
  }
  return { rows, letterRows };
}

/** Harfin satırı. O harfte kişi yoksa sonraki, o da yoksa önceki dolu harf. */
export function rowForLetter(letterRows: ReadonlyMap<string, number>, letters: readonly string[], position: number) {
  for (let i = position; i < letters.length; i++) {
    const row = letterRows.get(letters[i]);
    if (row !== undefined) {
      return row;
    }
  }
  for (let i = position - 1; i >= 0; i--) {
    const row = letterRows.get(letters[i]);
    if (row !== undefined) {
      return row;
    }
  }
  return undefined;
}

/** Listenin en üstünde görünen harf; favorilerdeyken veya liste boşken null. */
export function letterAt(letterRows: ReadonlyMap<string, number>, offsets: readonly number[], y: number): string | null {
  let current: string | null = null;
  // letterRows ekleme sırası liste sırasıdır.
  for (const [letter, row] of letterRows) {
    if (offsets[row] > y) {
      break;
    }
    current = letter;
  }
  return current;
}

/** Büyük/küçük harf ve Türkçe karakter farkı gözetmeden karşılaştırmak için. */
export const searchable = (s: string) => foldTurkish(s).toLowerCase();

/** İsim (herhangi bir kelime başı) veya numara ile arama. */
export function searchContacts(contacts: readonly Contact[], phones: readonly ContactPhone[], query: string): Contact[] {
  const text = searchable(query.trim());
  if (!text) {
    return [...contacts];
  }
  const digits = /^[\d\s()+-]+$/.test(text) ? text.replace(/\D/g, '') : '';
  const byNumber = new Set(
    digits ? phones.filter(p => p.number.replace(/\D/g, '').includes(digits)).map(p => p.contactId) : [],
  );
  return contacts.filter(c => ` ${searchable(c.name)}`.includes(` ${text}`) || byNumber.has(c.id));
}
