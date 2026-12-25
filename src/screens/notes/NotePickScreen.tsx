import React from 'react';
import type { NotePickProps } from '../../app/navigation';
import { ContactPicker } from '../../components/ContactPicker';
import { useI18n } from '../../i18n';
import { Toast } from '../../native/Toast';

/** Not yazılacak kişi. Seçilince sayfası, yazma alanı açık olarak gelir. */
export function NotePickScreen({ navigation }: NotePickProps) {
  const { t } = useI18n();
  return (
    <ContactPicker
      onPick={({ id }, numbers) => {
        if (numbers.length > 0) {
          navigation.replace('ContactDetail', { id, addNote: true });
        } else {
          Toast.show(t('contacts.noNumber'), Toast.SHORT);
        }
      }}
    />
  );
}
