import React from 'react';
import type { FavoritePickProps } from '../../app/navigation';
import { ContactPicker } from '../../components/ContactPicker';
import { usePhoneActions } from '../../hooks/UsePhoneActions';

/** Favorilere eklenecek kişi. Zaten favori olanlar listelenmez. */
export function FavoritePickScreen({ navigation }: FavoritePickProps) {
  const { setFavorite } = usePhoneActions();
  return (
    <ContactPicker
      hideFavorites
      onPick={contact => {
        navigation.goBack();
        setFavorite(contact.id, true);
      }}
    />
  );
}
