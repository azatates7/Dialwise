import React, { memo, useCallback, useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { NavigationProp, useNavigation } from '@react-navigation/native';
import type { RootStackParamList } from '../../app/navigation';
import { Avatar } from '../../components/Avatar';
import { Header } from '../../components/Header';
import { Icon } from '../../components/Icon';
import { Notice } from '../../components/Notice';
import { SearchField } from '../../components/SearchField';
import { usePhoneActions } from '../../hooks/UsePhoneActions';
import { alphabet, useI18n } from '../../i18n';
import type { Contact } from '../../native/Contacts';
import { requestContactsPermission } from '../../native/Permissions';
import { refreshContacts, useContacts } from '../../store/contacts';
import { useTheme } from '../../theme';
import { AlphabetIndex } from './AlphabetIndex';
import { buildRows, ContactListRow, rowForLetter, searchContacts } from './contactList';

// Sabit yükseklikler sayesinde indeks, çizilmemiş satırlara da doğrudan atlayabilir.
const HEADER_HEIGHT = 36;
const ROW_HEIGHT = 64;

export function ContactsScreen() {
  const { colors } = useTheme();
  const { t, lang } = useI18n();
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();
  const { status, contacts, phones } = useContacts();
  const { addContact } = usePhoneActions();
  const [query, setQuery] = useState('');
  const list = useRef<FlatList<ContactListRow>>(null);
  const searching = query.trim() !== '';

  const { rows, letterRows } = useMemo(() => {
    if (searching) {
      const found = searchContacts(contacts, phones, query);
      return {
        rows: found.map((contact): ContactListRow => ({ type: 'contact', key: String(contact.id), contact })),
        letterRows: new Map<string, number>(),
      };
    }
    return buildRows(contacts, lang, t('contacts.favorites'));
  }, [contacts, phones, query, searching, lang, t]);

  const offsets = useMemo(() => {
    let y = 0;
    return rows.map(row => {
      const offset = y;
      y += row.type === 'header' ? HEADER_HEIGHT : ROW_HEIGHT;
      return offset;
    });
  }, [rows]);

  const letters = useMemo(() => [...alphabet(lang), '#'], [lang]);
  const jump = useCallback(
    (position: number) => {
      const row = rowForLetter(letterRows, letters, position);
      if (row !== undefined) {
        list.current?.scrollToOffset({ offset: offsets[row], animated: false });
      }
    },
    [letterRows, letters, offsets],
  );
  const open = useCallback((id: number) => navigation.navigate('ContactDetail', { id }), [navigation]);
  const allow = () => {
    requestContactsPermission()
      .then(refreshContacts)
      .catch(() => undefined);
  };

  const empty = {
    loading: undefined,
    denied: <Notice text={t('contacts.permission')} action={t('recents.allow')} onAction={allow} />,
    error: <Notice text={t('contacts.error')} action={t('common.retry')} onAction={refreshContacts} />,
    ready: <Notice text={t(searching ? 'common.noResults' : 'contacts.empty')} />,
  }[status];

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <Header title={t('tabs.contacts')} />
      <SearchField value={query} onChange={setQuery} />
      <View style={styles.body}>
        <FlatList
          ref={list}
          data={rows}
          keyExtractor={row => row.key}
          renderItem={({ item }) =>
            item.type === 'header' ? (
              <Text
                maxFontSizeMultiplier={1.3}
                style={[styles.sectionTitle, { color: colors.textSecondary, backgroundColor: colors.background }]}>
                {item.title}
              </Text>
            ) : (
              <ContactRow contact={item.contact} onPress={open} />
            )
          }
          getItemLayout={(_, i) => ({
            index: i,
            offset: offsets[i] ?? 0,
            length: rows[i]?.type === 'header' ? HEADER_HEIGHT : ROW_HEIGHT,
          })}
          ListEmptyComponent={empty}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.list}
        />
        {letterRows.size > 0 && <AlphabetIndex letters={letters} onSelect={jump} />}
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('contacts.new')}
        onPress={() => addContact()}
        style={({ pressed }) => [styles.fab, { backgroundColor: colors.accent }, pressed && styles.pressed]}>
        <Icon name="ic_add" color={colors.onAccent} size={28} />
      </Pressable>
    </View>
  );
}

const ContactRow = memo(function ContactRowView({ contact, onPress }: { contact: Contact; onPress: (id: number) => void }) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={contact.name}
      onPress={() => onPress(contact.id)}
      style={({ pressed }) => [styles.row, { backgroundColor: pressed ? colors.surfaceVariant : colors.surface }]}>
      <Avatar name={contact.name} photo={contact.photo} size={40} />
      <Text maxFontSizeMultiplier={1.5} style={[styles.name, { color: colors.textPrimary }]} numberOfLines={1}>
        {contact.name}
      </Text>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  screen: { flex: 1 },
  body: { flex: 1, marginTop: 8 },
  // Son satırlar + butonunun altında kalmasın.
  list: { flexGrow: 1, paddingBottom: 96 },
  sectionTitle: {
    height: HEADER_HEIGHT,
    lineHeight: HEADER_HEIGHT,
    paddingHorizontal: 20,
    fontSize: 14,
    fontWeight: '600',
  },
  row: { height: ROW_HEIGHT, flexDirection: 'row', alignItems: 'center', gap: 14, paddingLeft: 20, paddingRight: 36 },
  name: { flex: 1, fontSize: 17 },
  fab: {
    position: 'absolute',
    right: 36,
    bottom: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    elevation: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.8 },
});
