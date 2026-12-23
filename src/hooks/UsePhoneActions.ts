import { useMemo } from 'react';
import { ToastAndroid } from 'react-native';
import { pickNumber } from '../components/SimPicker';
import { useI18n } from '../i18n';
import { Contacts } from '../native/Contacts';
import { openMessage, startCall } from '../native/PhoneActions';

/** Ara, mesaj ve kişi editörü komutları; başarısız olursa kullanıcıya kısa bir uyarı gösterir. */
export function usePhoneActions() {
  const { t } = useI18n();
  return useMemo(() => {
    const run = (action: Promise<void>, error: string) => {
      action.catch(() => ToastAndroid.show(error, ToastAndroid.SHORT));
    };
    // Birden çok numara varsa önce hangisi olduğu sorulur.
    const withNumber = async (numbers: readonly string[], action: (number: string) => Promise<void>) => {
      const number = numbers.length > 1 ? await pickNumber(numbers) : numbers[0];
      if (number) {
        await action(number);
      }
    };
    return {
      callAny: (numbers: readonly string[]) => run(withNumber(numbers, startCall), t('call.failed')),
      messageAny: (numbers: readonly string[]) => run(withNumber(numbers, openMessage), t('call.messageFailed')),
      call: (number: string) => run(startCall(number), t('call.failed')),
      message: (number: string) => run(openMessage(number), t('call.messageFailed')),
      addContact: (number: string | null = null) => run(Contacts.openInsert(number), t('contacts.editorFailed')),
      editContact: (id: number) => run(Contacts.openEdit(id), t('contacts.editorFailed')),
    };
  }, [t]);
}
