import React from 'react';
import type { SpeedDialPickProps } from '../../app/navigation';
import { ContactPicker } from '../../components/ContactPicker';
import { pickNumber } from '../../components/SimPicker';
import { useI18n } from '../../i18n';
import type { Contact } from '../../native/Contacts';
import { Toast } from '../../native/Toast';
import { getSettings, updateSettings } from '../../store/settings';

/** Hızlı arama tuşuna kişi seçimi. Birden çok numarası varsa hangisi olduğu sorulur. */
export function SpeedDialPickScreen({ route, navigation }: SpeedDialPickProps) {
  const { digit } = route.params;
  const { t } = useI18n();

  const choose = async (contact: Contact, numbers: string[]) => {
    if (numbers.length === 0) {
      Toast.show(t('contacts.noNumber'), Toast.SHORT);
      return;
    }
    const number = numbers.length > 1 ? await pickNumber(numbers) : numbers[0];
    if (number) {
      updateSettings({ speedDial: { ...getSettings().speedDial, [digit]: { name: contact.name, number } } });
      navigation.goBack();
    }
  };

  return <ContactPicker onPick={choose} />;
}
