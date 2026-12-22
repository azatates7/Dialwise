import { useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import { Contact, ContactPhone, Contacts } from '../native/Contacts';
import { hasContactsPermission } from '../native/Permissions';

export type ContactsState = {
  status: 'loading' | 'ready' | 'denied' | 'error';
  contacts: Contact[];
  phones: ContactPhone[];
};

// Rehber bir kez okunur; Tuş takımı (T9) ve Kişiler aynı veriyi kullanır.
let state: ContactsState = { status: 'loading', contacts: [], phones: [] };
let generation = 0;
const listeners = new Set<() => void>();
let stop: (() => void) | null = null;

function set(next: ContactsState) {
  state = next;
  listeners.forEach(l => l());
}

export async function refreshContacts(): Promise<void> {
  const current = ++generation;
  const apply = (next: ContactsState) => {
    if (current === generation) {
      set(next);
    }
  };
  try {
    if (!(await hasContactsPermission())) {
      apply({ status: 'denied', contacts: [], phones: [] });
      return;
    }
    const contacts = await Contacts.listAll();
    const phones = await Contacts.listAllPhones();
    apply({ status: 'ready', contacts, phones });
  } catch {
    // Önceden okunmuş liste varsa geçici bir hata onu silmez.
    if (state.status !== 'ready') {
      apply({ status: 'error', contacts: [], phones: [] });
    }
  }
}

function start(): () => void {
  refreshContacts();
  const subs = [
    Contacts.onChanged(refreshContacts),
    AppState.addEventListener('change', s => {
      // Rehber değişiklikleri olayla geliyor; öne gelince yalnızca izin sonradan verilmiş olabilir.
      if (s === 'active' && state.status !== 'ready') {
        refreshContacts();
      }
    }),
  ];
  return () => subs.forEach(s => s.remove());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  stop = stop ?? start();
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      stop?.();
      stop = null;
    }
  };
}

export function useContacts(): ContactsState {
  return useSyncExternalStore(subscribe, () => state);
}
