import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Avatar } from '../../components/Avatar';
import { useI18n } from '../../i18n';
import { useTheme } from '../../theme';
import type { FrequentContact } from './contactList';

const COLUMNS = 4;
const CELL_HEIGHT = 96;
const PADDING = 8;

/** Listede sabit yükseklik gerekir; harf dizini satır konumlarını bundan hesaplar. */
export const frequentHeight = (count: number) => Math.ceil(count / COLUMNS) * CELL_HEIGHT + PADDING * 2;

type Props = { items: readonly FrequentContact[]; onCall: (number: string) => void; onOpen: (id: number) => void };

/** Dokununca en çok görüşülen numarası aranır, basılı tutunca kişi açılır. */
export function FrequentContacts({ items, onCall, onOpen }: Props) {
  const { colors } = useTheme();
  const { t } = useI18n();
  return (
    <View style={[styles.grid, { height: frequentHeight(items.length), backgroundColor: colors.surface }]}>
      {items.map(({ contact, number }) => (
        <Pressable
          key={contact.id}
          accessibilityRole="button"
          accessibilityLabel={`${t('call.call')}, ${contact.name}`}
          onPress={() => onCall(number)}
          onLongPress={() => onOpen(contact.id)}
          style={({ pressed }) => [styles.cell, pressed && styles.pressed]}
        >
          <Avatar name={contact.name} photo={contact.photo} size={56} />
          <Text maxFontSizeMultiplier={1.2} style={[styles.name, { color: colors.textPrimary }]} numberOfLines={1}>
            {contact.name}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  // Sağda harf dizinine yer kalır.
  grid: { flexDirection: 'row', flexWrap: 'wrap', paddingVertical: PADDING, paddingLeft: 8, paddingRight: 28 },
  cell: { width: '25%', height: CELL_HEIGHT, alignItems: 'center', justifyContent: 'center', gap: 6 },
  name: { fontSize: 13, paddingHorizontal: 4 },
  pressed: { opacity: 0.6 },
});
