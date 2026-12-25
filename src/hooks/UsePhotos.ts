import { useMemo } from 'react';
import { tail } from '../screens/recents/callLogView';
import { useContacts } from '../store/contacts';

/** Numaranın son haneleri (tail) → kişinin fotoğrafı. Fotoğrafı olmayanlar yoktur. */
export function usePhotos(): ReadonlyMap<string, string> {
  const { contacts, phones } = useContacts();
  return useMemo(() => {
    const byId = new Map(contacts.map(c => [c.id, c.photo]));
    const photos = new Map<string, string>();
    for (const { contactId, number } of phones) {
      const photo = byId.get(contactId);
      if (photo) {
        photos.set(tail(number), photo);
      }
    }
    return photos;
  }, [contacts, phones]);
}
