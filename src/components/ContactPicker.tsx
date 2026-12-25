import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useI18n } from '../i18n';
import type { Contact } from '../native/Contacts';
import { requestContactsPermission } from '../native/Permissions';
import { searchContacts } from '../screens/contacts/contactList';
import { refreshContacts, useContacts } from '../store/contacts';
import { useTheme } from '../theme';
import { Avatar } from './Avatar';
import { CardItem } from './CardItem';
import { LIST_TUNING } from './listTuning';
import { Notice } from './Notice';
import { SearchField } from './SearchField';

/** Rehberden bir kişi seçme listesi. numbers: kişinin tüm numaraları, hiç yoksa boş. */
export function ContactPicker({
  onPick,
  hideFavorites = false,
  phonesOnly = false,
  hidden,
  header,
}: {
  onPick: (contact: Contact, numbers: string[]) => void;
  hideFavorites?: boolean;
  /** Yalnızca numarası olan kişiler. */
  phonesOnly?: boolean;
  /** Listelenmeyecek kişiler, örneğin zaten grupta olanlar. */
  hidden?: ReadonlySet<number>;
  /** Listenin başındaki satır. */
  header?: React.ReactElement;
}) {
  const { colors } = useTheme();
  const { t } = useI18n();
  const { status, contacts, phones } = useContacts();
  const [query, setQuery] = useState('');
  const rows = useMemo(() => {
    const found = query.trim() ? searchContacts(contacts, phones, query) : contacts;
    const callable = phonesOnly ? new Set(phones.map(p => p.contactId)) : null;
    return found.filter(
      c => !(hideFavorites && c.starred) && !hidden?.has(c.id) && (callable === null || callable.has(c.id)),
    );
  }, [contacts, phones, query, hideFavorites, phonesOnly, hidden]);
  const allow = () => {
    requestContactsPermission()
      .then(refreshContacts)
      .catch(() => undefined);
  };

  const empty = {
    loading: undefined,
    denied: <Notice text={t('contacts.permission')} action={t('recents.allow')} onAction={allow} />,
    error: <Notice text={t('contacts.error')} action={t('common.retry')} onAction={refreshContacts} />,
    ready: <Notice text={t(query.trim() ? 'common.noResults' : 'contacts.empty')} />,
  }[status];

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <SearchField value={query} onChange={setQuery} />
      <FlatList
        {...LIST_TUNING}
        data={rows}
        keyExtractor={item => String(item.id)}
        renderItem={({ item, index }) => (
          <CardItem first={index === 0} last={index === rows.length - 1}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={item.name}
              onPress={() =>
                onPick(
                  item,
                  phones.filter(p => p.contactId === item.id).map(p => p.number),
                )
              }
              style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surfaceVariant }]}
            >
              <Avatar name={item.name} photo={item.photo} size={44} />
              <Text style={[styles.name, { color: colors.textPrimary }]} numberOfLines={1}>
                {item.name}
              </Text>
            </Pressable>
          </CardItem>
        )}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.list}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingTop: 4 },
  list: { flexGrow: 1, paddingTop: 12, paddingBottom: 24 },
  row: { minHeight: 66, flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16 },
  name: { flex: 1, fontSize: 17 },
});
