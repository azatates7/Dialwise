// Aynı kişinin tekrarlanan kayıtları. React bağımlılığı yok: Jest'te doğrudan test edilir.
import type { Contact, ContactPhone } from '../../native/Contacts';
import { tail } from '../recents/callLogView';
import { searchable } from './contactList';

export type DuplicateSet = { key: string; contacts: Contact[]; reason: 'number' | 'name' };

/** Kısa numaralar (112, dahili) kişileri eşlemek için yetersizdir. */
const MIN_DIGITS = 7;

/**
 * Aynı numarası veya aynı tam adı olan kişiler. Tek kelimelik adlar ("Ali") farklı kişiler olabileceği için
 * yalnızca numarayla eşleşir.
 */
export function findDuplicates(contacts: readonly Contact[], phones: readonly ContactPhone[]): DuplicateSet[] {
  const parent = new Map(contacts.map(c => [c.id, c.id]));
  const root = (id: number): number => {
    const up = parent.get(id) as number;
    return up === id ? id : root(up);
  };
  const byNumber = new Set<number>();
  const join = (groups: Map<string, number[]>, mark?: Set<number>) => {
    for (const ids of groups.values()) {
      const unique = [...new Set(ids)];
      for (const id of unique.slice(1)) {
        parent.set(root(id), root(unique[0]));
      }
      if (unique.length > 1) {
        unique.forEach(id => mark?.add(id));
      }
    }
  };
  const add = (groups: Map<string, number[]>, key: string, id: number) =>
    groups.set(key, [...(groups.get(key) ?? []), id]);

  const numbers = new Map<string, number[]>();
  for (const { contactId, number } of phones) {
    const key = tail(number);
    if (key.length >= MIN_DIGITS && parent.has(contactId)) {
      add(numbers, key, contactId);
    }
  }
  join(numbers, byNumber);

  const names = new Map<string, number[]>();
  for (const { id, name } of contacts) {
    const key = searchable(name.trim()).replace(/\s+/g, ' ');
    if (key.includes(' ')) {
      add(names, key, id);
    }
  }
  join(names);

  const sets = new Map<number, Contact[]>();
  for (const contact of contacts) {
    const key = root(contact.id);
    sets.set(key, [...(sets.get(key) ?? []), contact]);
  }
  return [...sets.values()]
    .filter(set => set.length > 1)
    .map(set => ({
      key: set.map(c => c.id).join('-'),
      contacts: set,
      reason: set.every(c => byNumber.has(c.id)) ? 'number' : 'name',
    }));
}
