import { useMemo } from 'react';
import { FrequentContact, frequentContacts } from '../screens/contacts/contactList';
import { useContacts } from '../store/contacts';
import { useCallEntries } from './UseCallEntries';

/** Sayım yapılan son arama sayısı. */
const RECENT_CALLS = 500;

/** Son aramalarda en çok görüşülen kişiler. Kapalıyken arama geçmişi okunmaz. */
export function useFrequentContacts(enabled: boolean): FrequentContact[] {
  const { contacts, phones } = useContacts();
  const entries = useCallEntries(enabled, RECENT_CALLS);
  return useMemo(
    () => (enabled ? frequentContacts(entries, contacts, phones) : []),
    [enabled, entries, contacts, phones],
  );
}
