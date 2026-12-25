import { useCallback, useEffect, useState } from 'react';
import { ContactEditor, ContactGroup } from '../native/ContactEditor';
import { useContacts } from '../store/contacts';
import { useContactChanges } from './UseContactChanges';

/** Kişi grupları ve onları değiştirme. null: henüz okunmadı. */
export function useGroups() {
  const { contacts } = useContacts();
  const { change } = useContactChanges();
  const [groups, setGroups] = useState<ContactGroup[] | null>(null);
  const load = useCallback(
    () =>
      ContactEditor.groups()
        .then(setGroups)
        .catch(() => setGroups([])),
    [],
  );
  useEffect(() => {
    load();
  }, [load, contacts]);

  /** Başarılıysa true. */
  const update = useCallback(
    async (action: () => Promise<void>) => {
      const done = await change(async () => {
        await action();
        return true;
      }, 'groups.failed');
      await load();
      return done === true;
    },
    [change, load],
  );
  return { groups, update };
}
