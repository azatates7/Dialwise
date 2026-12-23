import { useCallback, useEffect, useMemo, useState } from 'react';
import { CallLog, CallLogEntry } from '../native/CallLog';
import { DialerRole } from '../native/DialerRole';
import { hasCallLogPermission } from '../native/Permissions';
import { FrequentContact, frequentContacts } from '../screens/contacts/contactList';
import { useContacts } from '../store/contacts';

/** Sayım yapılan son arama sayısı. */
const RECENT_CALLS = 500;
const NONE: CallLogEntry[] = [];

/** Son aramalarda en çok görüşülen kişiler. Kapalıyken arama geçmişi okunmaz. */
export function useFrequentContacts(enabled: boolean): FrequentContact[] {
  const { contacts, phones } = useContacts();
  const [entries, setEntries] = useState<CallLogEntry[]>(NONE);

  const load = useCallback(async () => {
    try {
      const allowed = DialerRole.isDefault() && (await hasCallLogPermission());
      setEntries(allowed ? await CallLog.query({ limit: RECENT_CALLS, offset: 0 }) : NONE);
    } catch {
      setEntries(NONE);
    }
  }, []);

  useEffect(() => {
    if (!enabled) {
      return undefined;
    }
    load();
    const sub = CallLog.onChanged(load);
    return () => sub.remove();
  }, [enabled, load]);

  return useMemo(
    () => (enabled ? frequentContacts(entries, contacts, phones) : []),
    [enabled, entries, contacts, phones],
  );
}
