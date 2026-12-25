import { useEffect } from 'react';
import { NavigationProp, useNavigation } from '@react-navigation/native';
import { parseContactLink } from '../app/contactLinks';
import type { RootStackParamList } from '../app/navigation';
import { useI18n } from '../i18n';
import { Contacts } from '../native/Contacts';
import { Links } from '../native/Links';
import { Toast } from '../native/Toast';
import { useContactImport } from './UseContactImport';

// Dil değişince Tabs yeniden kurulabilir; açılış adresi yalnızca bir kez işlenir.
let handledInitial = false;

/** Bildirim, kısayol ve başka uygulamalardan gelen kişi adreslerini açar. */
export function useContactLinks() {
  const { t } = useI18n();
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();
  const importContacts = useContactImport();

  useEffect(() => {
    const open = async (url: string | null | undefined) => {
      const link = parseContactLink(url);
      switch (link?.page) {
        case 'contact':
          navigation.navigate('ContactDetail', { id: link.id });
          break;
        case 'lookup': {
          const id = await Contacts.idOfKey(link.key).catch(() => 0);
          if (id > 0) {
            navigation.navigate('ContactDetail', { id });
          } else {
            Toast.show(t('contacts.notFound'), Toast.LONG);
          }
          break;
        }
        case 'edit':
          navigation.navigate('ContactEdit', { id: link.id, prefill: link.prefill });
          break;
        case 'new':
          navigation.navigate('ContactEdit', { prefill: link.prefill });
          break;
        case 'attach':
          navigation.navigate('ContactAttach', link.prefill);
          break;
        case 'recents':
          navigation.navigate('Tabs', { screen: 'Recents' }, { pop: true });
          break;
        case 'import':
          importContacts('opened');
          break;
      }
    };
    if (!handledInitial) {
      Links.getInitial()
        .then(url => {
          if (!handledInitial) {
            handledInitial = true;
            open(url);
          }
        })
        .catch(() => undefined);
    }
    const sub = Links.onUrl(url => {
      open(url);
    });
    return () => sub.remove();
  }, [navigation, importContacts, t]);
}
