import { useMemo } from 'react';
import { Alert } from 'react-native';
import { TKey, useI18n } from '../i18n';
import { ContactEditor, MAX_DELETE, MAX_MERGE } from '../native/ContactEditor';
import type { Contact } from '../native/Contacts';
import { requestContactsEditPermission } from '../native/Permissions';
import { Toast } from '../native/Toast';
import { refreshContacts } from '../store/contacts';

type Person = Pick<Contact, 'id' | 'name'>;

/** Rehberi değiştiren işlemler. Silme ve birleştirme her zaman onay ister. */
export function useContactChanges() {
  const { t } = useI18n();
  return useMemo(() => {
    /** İzni denetler, işlemi yapar, listeyi yeniler. Olmazsa kısa bir uyarı gösterir ve null döner. */
    const change = async <T>(action: () => Promise<T>, failed: TKey): Promise<T | null> => {
      if (!(await requestContactsEditPermission().catch(() => false))) {
        Toast.show(t('contacts.editPermission'), Toast.LONG);
        return null;
      }
      try {
        return await action();
      } catch {
        Toast.show(t(failed), Toast.LONG);
        return null;
      } finally {
        await refreshContacts();
      }
    };

    /** Tek seferde en çok MAX_DELETE kişi; fazlası seçiliyse uyarır ve hiçbirini silmez. */
    const remove = (people: readonly Person[], onDone: () => void) => {
      if (people.length === 0) {
        return;
      }
      if (people.length > MAX_DELETE) {
        Alert.alert(
          t('contacts.deleteLimitTitle', { max: MAX_DELETE }),
          t('contacts.deleteLimit', { count: people.length, max: MAX_DELETE }),
          [{ text: t('common.ok') }],
        );
        return;
      }
      const names = people.map(p => p.name).join(', ');
      Alert.alert(
        people.length === 1
          ? t('contacts.deleteOne', { name: names })
          : t('contacts.deleteMany', { count: people.length }),
        people.length === 1 ? t('contacts.deleteDetail') : `${names}\n\n${t('contacts.deleteDetail')}`,
        [
          { text: t('common.cancel'), style: 'cancel' },
          {
            text: t('records.delete'),
            style: 'destructive',
            onPress: async () => {
              const count = await change(() => ContactEditor.remove(people.map(p => p.id)), 'contacts.deleteFailed');
              if (count !== null) {
                onDone();
              }
            },
          },
        ],
      );
    };

    const merge = (people: readonly Person[], onDone: () => void) => {
      if (people.length > MAX_MERGE) {
        Toast.show(t('contacts.mergeLimit', { max: MAX_MERGE }), Toast.LONG);
        return;
      }
      Alert.alert(
        t('contacts.mergeAsk', { count: people.length }),
        t('contacts.mergeDetail', { names: people.map(p => p.name).join(', ') }),
        [
          { text: t('common.cancel'), style: 'cancel' },
          {
            text: t('contacts.merge'),
            onPress: async () => {
              const id = await change(() => ContactEditor.merge(people.map(p => p.id)), 'contacts.mergeFailed');
              if (id !== null) {
                onDone();
              }
            },
          },
        ],
      );
    };
    return { change, remove, merge };
  }, [t]);
}
