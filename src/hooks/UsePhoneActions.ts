import { useMemo } from 'react';
import { NavigationProp, useNavigation } from '@react-navigation/native';
import type { RootStackParamList } from '../app/navigation';
import { pickNumber, pickOption } from '../components/SimPicker';
import { useI18n } from '../i18n';
import { ContactDetail, Contacts } from '../native/Contacts';
import { requestContactsEditPermission } from '../native/Permissions';
import { openMessage, startCall, startVoicemail } from '../native/PhoneActions';
import { Toast } from '../native/Toast';
import { Transfer } from '../native/Transfer';
import { refreshContacts } from '../store/contacts';

/** Ara, mesaj ve kişi editörü komutları; başarısız olursa kullanıcıya kısa bir uyarı gösterir. */
export function usePhoneActions() {
  const { t } = useI18n();
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();
  return useMemo(() => {
    const run = (action: Promise<void>, error: string) => {
      action.catch(() => Toast.show(error, Toast.SHORT));
    };
    // Birden çok numara varsa önce hangisi olduğu sorulur.
    const withNumber = async (numbers: readonly string[], action: (number: string) => Promise<void>) => {
      const number = numbers.length > 1 ? await pickNumber(numbers) : numbers[0];
      if (number) {
        await action(number);
      }
    };
    const share = async (contact: ContactDetail) => {
      const what = await pickOption('share.title', [
        { id: 'text', label: t('share.nameAndNumber') },
        { id: 'number', label: t('share.numberOnly') },
        { id: 'card', label: t('share.card') },
      ]);
      if (what === 'card') {
        await Transfer.shareCards([contact.id]);
      } else if (what) {
        await withNumber(
          contact.numbers.map(n => n.number),
          number => Transfer.shareText(what === 'text' ? `${contact.name}\n${number}` : number),
        );
      }
    };
    const star = async (id: number, favorite: boolean) => {
      if (!(await requestContactsEditPermission())) {
        Toast.show(t('contacts.favoritePermission'), Toast.LONG);
        return;
      }
      await Contacts.setStarred(id, favorite);
      await refreshContacts();
    };
    const voicemail = async () => {
      if (!(await startVoicemail())) {
        Toast.show(t('call.noVoicemail'), Toast.LONG);
      }
    };
    return {
      callVoicemail: () => run(voicemail(), t('call.failed')),
      shareContact: (contact: ContactDetail) => run(share(contact), t('share.failed')),
      callAny: (numbers: readonly string[]) => run(withNumber(numbers, startCall), t('call.failed')),
      messageAny: (numbers: readonly string[]) =>
        run(
          withNumber(numbers, number => openMessage(number)),
          t('call.messageFailed'),
        ),
      call: (number: string) => run(startCall(number), t('call.failed')),
      message: (...numbers: string[]) => run(openMessage(...numbers), t('call.messageFailed')),
      /** Yeni kişi; numara verilirse var olan kişiye de eklenebilir. */
      addContact: (number?: string) =>
        number ? navigation.navigate('ContactAttach', { phone: number }) : navigation.navigate('ContactEdit', {}),
      /** Yıldız telefonun rehberine yazılır; diğer kişi uygulamalarında da görünür. */
      setFavorite: (id: number, favorite: boolean) => run(star(id, favorite), t('contacts.favoriteFailed')),
      editContact: (id: number) => navigation.navigate('ContactEdit', { id }),
    };
  }, [t, navigation]);
}
