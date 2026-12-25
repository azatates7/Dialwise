import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Avatar } from '../../components/Avatar';
import { Icon } from '../../components/Icon';
import { useI18n } from '../../i18n';
import type { Contact } from '../../native/Contacts';
import { useTheme } from '../../theme';
import type { FrequentContact } from './contactList';

const COLUMNS = 4;
const CELL_HEIGHT = 98;

/** Listede sabit yükseklik gerekir; harf dizini satır konumlarını bundan hesaplar. */
export const gridHeight = (count: number) => Math.ceil(count / COLUMNS) * CELL_HEIGHT;

type FrequentProps = {
  items: readonly FrequentContact[];
  onCall: (number: string) => void;
  onOpen: (id: number) => void;
};

/** Sık arananlar. Dokununca en çok görüşülen numarası aranır, basılı tutunca kişi açılır. */
export function FrequentContacts({ items, onCall, onOpen }: FrequentProps) {
  const { t } = useI18n();
  return (
    <View style={[styles.grid, { height: gridHeight(items.length) }]}>
      {items.map(({ contact, number }) => (
        <Person
          key={contact.id}
          contact={contact}
          label={`${t('call.call')}, ${contact.name}`}
          onPress={() => onCall(number)}
          onLongPress={() => onOpen(contact.id)}
        />
      ))}
    </View>
  );
}

type FavoriteProps = { items: readonly Contact[]; onOpen: (id: number) => void; onAdd: () => void };

/** Favoriler ve sonda "Ekle". Dokununca kişi açılır. */
export function FavoriteContacts({ items, onOpen, onAdd }: FavoriteProps) {
  const { colors } = useTheme();
  const { t } = useI18n();
  return (
    <View style={[styles.grid, { height: gridHeight(items.length + 1) }]}>
      {items.map(contact => (
        <Person
          key={contact.id}
          contact={contact}
          label={`${t('contacts.favorite')}, ${contact.name}`}
          onPress={() => onOpen(contact.id)}
        />
      ))}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('contacts.addFavorite')}
        onPress={onAdd}
        style={({ pressed }) => [styles.cell, pressed && styles.pressed]}
      >
        <View style={[styles.add, { borderColor: colors.textSecondary }]}>
          <Icon name="ic_add" color={colors.textSecondary} size={26} />
        </View>
        <Text maxFontSizeMultiplier={1.2} style={[styles.name, { color: colors.textSecondary }]} numberOfLines={1}>
          {t('contacts.add')}
        </Text>
      </Pressable>
    </View>
  );
}

type PersonProps = { contact: Contact; label: string; onPress: () => void; onLongPress?: () => void };

function Person({ contact, label, onPress, onLongPress }: PersonProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      onLongPress={onLongPress}
      style={({ pressed }) => [styles.cell, pressed && styles.pressed]}
    >
      <Avatar name={contact.name} photo={contact.photo} size={60} />
      {/* Dar sütunda tam ad sığmaz; ilk ad yeterli. */}
      <Text maxFontSizeMultiplier={1.2} style={[styles.name, { color: colors.textPrimary }]} numberOfLines={1}>
        {contact.name.trim().split(/\s+/)[0]}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // Sağda harf dizinine yer kalır.
  grid: { flexDirection: 'row', flexWrap: 'wrap', paddingLeft: 8, paddingRight: 32 },
  cell: { width: '25%', height: CELL_HEIGHT, alignItems: 'center', justifyContent: 'center', gap: 6 },
  add: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { fontSize: 14, paddingHorizontal: 4 },
  pressed: { opacity: 0.6 },
});
