import { useCallback } from 'react';
import { Alert } from 'react-native';
import { pickAccount } from '../components/accountPicker';
import { useI18n } from '../i18n';
import { ContactEditor } from '../native/ContactEditor';
import { requestContactsEditPermission } from '../native/Permissions';
import { Toast } from '../native/Toast';
import { CANCELLED, Transfer } from '../native/Transfer';
import { refreshContacts } from '../store/contacts';

const SOURCES = {
  file: Transfer.findInFile,
  /** Başka uygulamadan "Rehberim ile aç" denen dosya. */
  opened: Transfer.findInPending,
  sim: Transfer.findInSim,
};

/** Kişileri okur, kaç yeni kişi bulunduğunu söyler, onaylanırsa seçilen yere ekler. */
export function useContactImport() {
  const { t } = useI18n();
  return useCallback(
    async (source: keyof typeof SOURCES) => {
      const toast = (text: string) => Toast.show(text, Toast.LONG);
      const add = async () => {
        try {
          const accounts = await ContactEditor.accounts();
          const account = accounts.length > 1 ? await pickAccount(accounts, t) : accounts[0];
          if (account) {
            const added = await Transfer.importFound(account.type, account.name);
            toast(t('backup.imported', { count: added }));
          }
        } catch {
          toast(t('backup.importFailed'));
        }
        await refreshContacts();
      };
      if (!(await requestContactsEditPermission().catch(() => false))) {
        toast(t('contacts.editPermission'));
        return;
      }
      try {
        const count = await SOURCES[source]();
        if (count === CANCELLED) {
          return;
        }
        if (count === 0) {
          toast(t('backup.nothingToImport'));
          return;
        }
        Alert.alert(t('backup.importAsk', { count }), t('backup.importAskDetail'), [
          { text: t('common.cancel'), style: 'cancel' },
          { text: t('contacts.add'), onPress: add },
        ]);
      } catch {
        toast(t(source === 'sim' ? 'backup.simFailed' : 'backup.contactsInvalid'));
      }
    },
    [t],
  );
}
