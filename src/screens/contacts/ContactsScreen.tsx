import React, { memo, useCallback, useMemo, useRef, useState } from 'react';
import { BackHandler, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { NavigationProp, useFocusEffect, useNavigation, useScrollToTop } from '@react-navigation/native';
import { FEATURES } from '../../app/features';
import type { RootStackParamList } from '../../app/navigation';
import { Avatar } from '../../components/Avatar';
import { CardItem } from '../../components/CardItem';
import { Header } from '../../components/Header';
import { Icon } from '../../components/Icon';
import { LIST_TUNING } from '../../components/listTuning';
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
import { SelectionBar } from './SelectionBar';
import { ActiveLetter, createActiveLetter, useIsActiveLetter } from './activeLetter';
import { AlphabetIndex } from './AlphabetIndex';
import { buildRows, ContactListRow, letterAt, rowForLetter, searchContacts } from './contactList';
import { FavoriteContacts, FrequentContacts, gridHeight } from './PeopleGrid';

// Sabit yükseklikler sayesinde indeks, çizilmemiş satırlara da doğrudan atlayabilir.
const HEADER_HEIGHT = 40;
const ROW_HEIGHT = 66;
const NO_NUMBERS: readonly string[] = [];
const CONTACT_PAGES = FEATURES.contactTools ? (['Groups', 'Duplicates'] as const) : [];

function rowHeight(row: ContactListRow): number {
  switch (row.type) {
    case 'header':
      return HEADER_HEIGHT;
    case 'frequent':
      return gridHeight(row.items.length);
    case 'favorites':
      return gridHeight(row.items.length + 1);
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
  const frequent = useFrequentContacts(FEATURES.calls && frequentContacts);
  // Liste kaydırılmadan önce boş: açılışta harf parlamaz.
  const [activeLetter] = useState(createActiveLetter);
  const [query, setQuery] = useState('');
  // null: seçim yok. Basılı tutunca başlar.
  const [selected, setSelected] = useState<ReadonlySet<number> | null>(null);
  const list = useRef<FlatList<ContactListRow>>(null);
  // Açık sekmeye yeniden dokununca liste başa döner.
  useScrollToTop(list);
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

  /** Kişinin numaraları ve "Cep, İş" gibi türleri. */
  const numbers = useMemo(() => {
    const byContact = new Map<number, { numbers: string[]; labels: string }>();
    for (const { contactId, number, label = '' } of phones) {
      const known = byContact.get(contactId);
      if (!known) {
        byContact.set(contactId, { numbers: [number], labels: label });
        continue;
      }
      known.numbers.push(number);
      if (label && !known.labels.split(', ').includes(label)) {
        known.labels = [known.labels, label].filter(Boolean).join(', ');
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
  const toggle = useCallback((id: number) => {
    setSelected(previous => {
      const next = new Set(previous);
      if (!next.delete(id)) {
        next.add(id);
      }
      return next.size > 0 ? next : null;
    });
  }, []);
  const selecting = selected !== null;
  useFocusEffect(
    useCallback(() => {
      if (!selecting) {
        return undefined;
      }
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        setSelected(null);
        return true;
      });
      return () => sub.remove();
    }, [selecting]),
  );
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
      {selected ? (
        <SelectionBar selected={contacts.filter(c => selected.has(c.id))} onClose={() => setSelected(null)} />
      ) : (
        <Header
          title={t('tabs.contacts')}
          action={{ icon: 'ic_add', label: t('contacts.new'), color: colors.accent, onPress: () => addContact() }}
          menu={CONTACT_PAGES}
        />
      )}
      <SearchField
        value={query}
        onChange={setQuery}
        placeholder={contacts.length > 1 ? t('contacts.searchIn', { count: contacts.length }) : undefined}
      />
      <View style={styles.body}>
        <FlatList
          {...LIST_TUNING}
          ref={list}
          data={rows}
          keyExtractor={row => row.key}
          renderItem={({ item, index }) =>
            item.type === 'header' ? (
              <ListHeader title={item.title} rowKey={item.key} active={activeLetter} />
            ) : item.type === 'frequent' ? (
              <View pointerEvents={selecting ? 'none' : 'auto'} style={selecting && styles.inactive}>
                <FrequentContacts items={item.items} onCall={call} onOpen={open} />
              </View>
            ) : item.type === 'favorites' ? (
              <View pointerEvents={selecting ? 'none' : 'auto'} style={selecting && styles.inactive}>
                <FavoriteContacts items={item.items} onOpen={open} onAdd={() => navigation.navigate('FavoritePick')} />
              </View>
            ) : (
              <ContactRow
                contact={item.contact}
                first={rows[index - 1]?.type !== 'contact'}
                last={rows[index + 1]?.type !== 'contact'}
                indexed={letterRows.size > 0}
                labels={numbers.get(item.contact.id)?.labels ?? ''}
                numbers={(swipeActions && !selecting && numbers.get(item.contact.id)?.numbers) || NO_NUMBERS}
                selected={selected?.has(item.contact.id)}
                onPress={selecting ? toggle : open}
                onLongPress={toggle}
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
          onScroll={e => activeLetter.set(letterAt(letterRows, offsets, e.nativeEvent.contentOffset.y))}
          scrollEventThrottle={32}
          ListEmptyComponent={empty}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.list}
        />
        {letterRows.size > 0 && <AlphabetIndex letters={letters} onSelect={jump} active={activeLetter} />}
      </View>
    </View>
  );
}

type ListHeaderProps = { title: string; rowKey: string; active: ActiveLetter };

const ListHeader = memo(function ListHeaderView({ title, rowKey, active }: ListHeaderProps) {
  const { colors } = useTheme();
  const isActive = useIsActiveLetter(active, rowKey.replace(/^letter-/, ''));
  return (
    <Text
      maxFontSizeMultiplier={1.3}
      style={[
        styles.sectionTitle,
        { color: isActive ? colors.accent : colors.textSecondary, backgroundColor: colors.background },
      ]}
    >
      {title}
    </Text>
  );
});

type ContactRowProps = {
  contact: Contact;
  first: boolean;
  last: boolean;
  /** Sağda harf dizini var: kart ona yer bırakır. */
  indexed: boolean;
  labels: string;
  /** Boşsa satır kaydırılamaz. */
  numbers: readonly string[];
  /** Seçim yapılmıyorsa undefined. */
  selected?: boolean;
  onPress: (id: number) => void;
  onLongPress: (id: number) => void;
  onCall: (numbers: readonly string[]) => void;
  onMessage: (numbers: readonly string[]) => void;
};

/** Dokununca detay, sağa kaydırınca arama, sola kaydırınca mesaj, basılı tutunca seçim. */
const ContactRow = memo(function ContactRowView(props: ContactRowProps) {
  const { contact, first, last, indexed, labels, numbers, selected, onPress, onLongPress, onCall, onMessage } = props;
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
      accessibilityState={{ selected }}
      onPress={() => onPress(contact.id)}
      onLongPress={() => onLongPress(contact.id)}
      style={({ pressed }) => [
        styles.row,
        { backgroundColor: selected ? colors.accentSoft : pressed ? colors.surfaceVariant : colors.surface },
      ]}
    >
      {selected ? (
        <View style={[styles.check, { backgroundColor: colors.accent }]}>
          <Icon name="ic_check" color={colors.onAccent} size={24} />
        </View>
      ) : (
        <Avatar name={contact.name} photo={contact.photo} size={44} />
      )}
      <View style={styles.texts}>
        <Text maxFontSizeMultiplier={1.3} style={[styles.name, { color: colors.textPrimary }]} numberOfLines={1}>
          {contact.name}
        </Text>
        {labels !== '' && (
          <Text maxFontSizeMultiplier={1.3} style={{ color: colors.textSecondary }} numberOfLines={1}>
            {labels}
          </Text>
        )}
      </View>
    </Pressable>
  );
  return (
    <CardItem first={first} last={last} style={indexed && styles.indexed}>
      {numbers.length > 0 ? (
        <SwipeableRow onSwipeRight={() => onCall(numbers)} onSwipeLeft={() => onMessage(numbers)}>
          {row}
        </SwipeableRow>
      ) : (
        row
      )}
    </CardItem>
  );
});

const styles = StyleSheet.create({
  screen: { flex: 1 },
  body: { flex: 1, marginTop: 8 },
  list: { flexGrow: 1, paddingBottom: 24 },
  sectionTitle: {
    height: HEADER_HEIGHT,
    lineHeight: HEADER_HEIGHT,
    paddingHorizontal: 24,
    fontSize: 14,
    fontWeight: '600',
  },
  row: { height: ROW_HEIGHT, flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16 },
  indexed: { marginRight: 32 },
  inactive: { opacity: 0.4 },
  check: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  texts: { flex: 1, gap: 2 },
  name: { fontSize: 17 },
});
