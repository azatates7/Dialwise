import { NavigationProp, useNavigation } from '@react-navigation/native';
import { FEATURES } from '../../app/features';
import type { RootStackParamList } from '../../app/navigation';
import { pickNumber, pickOption } from '../../components/SimPicker';
import { useCallbackReminder } from '../../hooks/UseCallbackReminder';
import { useContactChanges } from '../../hooks/UseContactChanges';
import { useI18n } from '../../i18n';
import { ContactEditor } from '../../native/ContactEditor';
import type { ContactDetail } from '../../native/Contacts';
import { Toast } from '../../native/Toast';

/** Kişi sayfasının ⋮ menüsü. */
export function useContactMenu({ id, name, numbers }: ContactDetail): () => Promise<void> {
  const { t } = useI18n();
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();
  const { change, remove } = useContactChanges();
  const remind = useCallbackReminder();
  return async () => {
    const choice = await pickOption('menu.more', [
      { id: 'qr', label: t('contacts.qr') },
      // Android'de hatırlatma cevapsız aramadan kurulur; iPhone'da arama geçmişi olmadığı için buradan.
      ...(!FEATURES.calls && numbers.length > 0 ? [{ id: 'remind', label: t('followUp.remind') }] : []),
      ...(FEATURES.contactTools
        ? [
            { id: 'groups', label: t('menu.groups') },
            { id: 'ringtone', label: t('contacts.ringtone') },
            { id: 'shortcut', label: t('contacts.shortcut') },
          ]
        : []),
      { id: 'delete', label: t('contacts.delete') },
    ]);
    switch (choice) {
      case 'qr':
        navigation.navigate('ContactQr', { id });
        break;
      case 'remind': {
        const number = numbers.length > 1 ? await pickNumber(numbers.map(n => n.number)) : numbers[0].number;
        if (number) {
          await remind(number);
        }
        break;
      }
      case 'groups':
        navigation.navigate('ContactGroups', { ids: [id] });
        break;
      case 'ringtone':
        await change(() => ContactEditor.pickRingtone(id), 'contacts.ringtoneFailed');
        break;
      case 'shortcut':
        if (!(await ContactEditor.addShortcut(id).catch(() => false))) {
          Toast.show(t('contacts.shortcutFailed'), Toast.LONG);
        }
        break;
      case 'delete':
        remove([{ id, name }], () => navigation.goBack());
        break;
    }
  };
}
