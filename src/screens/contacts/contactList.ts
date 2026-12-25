// Kişi listesinin satır, indeks ve arama mantığı. React bağımlılığı yok: Jest'te doğrudan test edilir.
import { alphabet, foldTurkish, indexLetter, Lang } from '../../i18n/format';
import type { CallLogEntry } from '../../native/CallLog';
import type { Contact, ContactPhone } from '../../native/Contacts';
import { tail } from '../recents/callLogView';

export type ContactListRow =
  | { type: 'header'; key: string; title: string }
  | { type: 'frequent'; key: string; items: readonly FrequentContact[] }
  | { type: 'favorites'; key: string; items: readonly Contact[] }
  | { type: 'contact'; key: string; contact: Contact };

/** number: kişinin en çok görüşülen numarası. */
export type FrequentContact = { contact: Contact; number: string };

/** En çok görüşülen kişiler. Bağlanmayan aramalar sayılmaz; eşitlikte son görüşülen öne geçer. */
export function frequentContacts(
  entries: readonly Pick<CallLogEntry, 'number' | 'duration'>[],
  contacts: readonly Contact[],
  phones: readonly ContactPhone[],
  limit = 8,
): FrequentContact[] {
  const owners = new Map(phones.map(p => [tail(p.number), p.contactId]));
  const byId = new Map(contacts.map(c => [c.id, c]));
  const counts = new Map<number, { total: number; numbers: Map<string, number> }>();
  for (const { number, duration } of entries) {
    const id = number && duration > 0 ? owners.get(tail(number)) : undefined;
    if (id === undefined || !byId.has(id)) {
      continue;
    }
    const count = counts.get(id) ?? { total: 0, numbers: new Map<string, number>() };
    count.total++;
    count.numbers.set(number, (count.numbers.get(number) ?? 0) + 1);
    counts.set(id, count);
  }
  // Map ekleme sırası yeniden eskiyedir ve sıralama kararlıdır.
  return [...counts]
    .sort(([, a], [, b]) => b.total - a.total)
    .slice(0, limit)
    .map(([id, { numbers }]) => ({
      contact: byId.get(id) as Contact,
      number: [...numbers].sort((a, b) => b[1] - a[1])[0][0],
    }));
}

/** Satırlar ve her indeks harfinin ilk satırı. Kişiler alfabetik sıralı gelmelidir. */
export function buildRows(
  contacts: readonly Contact[],
  lang: Lang,
  favoritesTitle: string,
  frequent: { title: string; items: readonly FrequentContact[] } = { title: '', items: [] },
) {
  const rows: ContactListRow[] = [];
  if (frequent.items.length > 0) {
    rows.push({ type: 'header', key: 'frequent-title', title: frequent.title });
    rows.push({ type: 'frequent', key: 'frequent', items: frequent.items });
  }
  const letterRows = new Map<string, number>();

  const starred = contacts.filter(c => c.starred);
  if (starred.length > 0) {
    rows.push({ type: 'header', key: 'favorites', title: favoritesTitle });
    rows.push({ type: 'favorites', key: 'favorite-people', items: starred });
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

/**
 * Kenardaki indeksin hücreleri: her üç harften biri yazılır, aradakiler tek noktadır.
 * Hücreler harf sayısıyla orantılı yükseklikte çizilir; dokunulan yer yine her harfe karşılık gelir.
 */
export function indexCells(letters: readonly string[]): string[][] {
  const cells: string[][] = [];
  const last = letters.length - 1;
  for (let i = 0; i < last; i += 3) {
    cells.push([letters[i]]);
    if (i + 1 < last) {
      cells.push(letters.slice(i + 1, Math.min(i + 3, last)));
    }
  }
  return [...cells, letters.slice(last)];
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
export function letterAt(
  letterRows: ReadonlyMap<string, number>,
  offsets: readonly number[],
  y: number,
): string | null {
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
export function searchContacts(
  contacts: readonly Contact[],
  phones: readonly ContactPhone[],
  query: string,
): Contact[] {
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
