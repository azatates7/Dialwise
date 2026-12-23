import React, { memo, useCallback, useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { NavigationProp, useNavigation } from '@react-navigation/native';
import type { RootStackParamList } from '../../app/navigation';
import { Avatar } from '../../components/Avatar';
import { Header } from '../../components/Header';
import { Icon } from '../../components/Icon';
import { Notice } from '../../components/Notice';
import { SearchField } from '../../components/SearchField';
import { SwipeableRow } from '../../components/SwipeableRow';
import { useFrequentContacts } from '../../hooks/UseFrequentContacts';
import { usePhoneActions } from '../../hooks/UsePhoneActions';
import { alphabet, useI18n } from '../../i18n';
import type { Contact } from '../../native/Contacts';
import { requestContactsPermission } from '../../native/Permissions';
import { refreshContacts, useContacts } from '../../store/contacts';
import { useSettings } from '../../store/settings';
import { useTheme } from '../../theme';
import { AlphabetIndex } from './AlphabetIndex';
import { buildRows, ContactListRow, letterAt, rowForLetter, searchContacts } from './contactList';
import { FrequentContacts, frequentHeight } from './FrequentContacts';

// Sabit yükseklikler sayesinde indeks, çizilmemiş satırlara da doğrudan atlayabilir.
const HEADER_HEIGHT = 36;
const ROW_HEIGHT = 64;
const NO_NUMBERS: readonly string[] = [];

function rowHeight(row: ContactListRow): number {
  switch (row.type) {
    case 'header':
      return HEADER_HEIGHT;
    case 'frequent':
      return frequentHeight(row.items.length);
    default:
      return ROW_HEIGHT;
  }
}

export function ContactsScreen() {
  const { colors } = useTheme();
  const { t, lang } = useI18n();
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();
  const { status, contacts, phones } = useContacts();
  const { addContact, call, callAny, messageAny } = usePhoneActions();
  const { swipeActions, frequentContacts } = useSettings();
  const frequent = useFrequentContacts(frequentContacts);
  // Liste kaydırılmadan önce null: açılışta harf parlamaz.
  const [activeLetter, setActiveLetter] = useState<string | null>(null);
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
    return buildRows(contacts, lang, t('contacts.favorites'), { title: t('contacts.frequent'), items: frequent });
  }, [contacts, phones, query, searching, lang, t, frequent]);

  const offsets = useMemo(() => {
    let y = 0;
    return rows.map(row => {
      const offset = y;
      y += rowHeight(row);
      return offset;
    });
  }, [rows]);

  const numbers = useMemo(() => {
    const byContact = new Map<number, string[]>();
    for (const { contactId, number } of phones) {
      const known = byContact.get(contactId);
      if (known) {
        known.push(number);
      } else {
        byContact.set(contactId, [number]);
      }
    }
    return byContact;
  }, [phones]);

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
                style={[
                  styles.sectionTitle,
                  {
                    color: item.key === `letter-${activeLetter}` ? colors.accent : colors.textSecondary,
                    backgroundColor: colors.background,
                  },
                ]}
              >
                {item.title}
              </Text>
            ) : item.type === 'frequent' ? (
              <FrequentContacts items={item.items} onCall={call} onOpen={open} />
            ) : (
              <ContactRow
                contact={item.contact}
                numbers={(swipeActions && numbers.get(item.contact.id)) || NO_NUMBERS}
                onPress={open}
                onCall={callAny}
                onMessage={messageAny}
              />
            )
          }
          getItemLayout={(_, i) => ({
            index: i,
            offset: offsets[i] ?? 0,
            length: rows[i] ? rowHeight(rows[i]) : ROW_HEIGHT,
          })}
          onScroll={e => setActiveLetter(letterAt(letterRows, offsets, e.nativeEvent.contentOffset.y))}
          scrollEventThrottle={32}
          ListEmptyComponent={empty}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.list}
        />
        {letterRows.size > 0 && <AlphabetIndex letters={letters} onSelect={jump} active={activeLetter} />}
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('contacts.new')}
        onPress={() => addContact()}
        style={({ pressed }) => [styles.fab, { backgroundColor: colors.accent }, pressed && styles.pressed]}
      >
        <Icon name="ic_add" color={colors.onAccent} size={28} />
      </Pressable>
    </View>
  );
}

type ContactRowProps = {
  contact: Contact;
  /** Boşsa satır kaydırılamaz. */
  numbers: readonly string[];
  onPress: (id: number) => void;
  onCall: (numbers: readonly string[]) => void;
  onMessage: (numbers: readonly string[]) => void;
};

/** Dokununca detay, sağa kaydırınca arama, sola kaydırınca mesaj. */
const ContactRow = memo(function ContactRowView({ contact, numbers, onPress, onCall, onMessage }: ContactRowProps) {
  const { colors } = useTheme();
  const { t } = useI18n();
  const row = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={contact.name}
      // Ekran okuyucuda kaydırma hareketi yapılamaz; aynı işlemler menüden sunulur.
      accessibilityActions={
        numbers.length > 0
          ? [
              { name: 'call', label: t('call.call') },
              { name: 'message', label: t('call.message') },
            ]
          : undefined
      }
      onAccessibilityAction={e => (e.nativeEvent.actionName === 'call' ? onCall : onMessage)(numbers)}
      onPress={() => onPress(contact.id)}
      style={({ pressed }) => [styles.row, { backgroundColor: pressed ? colors.surfaceVariant : colors.surface }]}
    >
      <Avatar name={contact.name} photo={contact.photo} size={40} />
      <Text maxFontSizeMultiplier={1.5} style={[styles.name, { color: colors.textPrimary }]} numberOfLines={1}>
        {contact.name}
      </Text>
    </Pressable>
  );
  return numbers.length > 0 ? (
    <SwipeableRow onSwipeRight={() => onCall(numbers)} onSwipeLeft={() => onMessage(numbers)}>
      {row}
    </SwipeableRow>
  ) : (
    row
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
