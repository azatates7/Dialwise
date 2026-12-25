import React, { useEffect, useMemo, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Avatar } from '../../components/Avatar';
import { CardItem } from '../../components/CardItem';
import { Icon } from '../../components/Icon';
import { Notice } from '../../components/Notice';
import { SearchField } from '../../components/SearchField';
import { useI18n } from '../../i18n';
import { requestContactsPermission } from '../../native/Permissions';
import { Recordings } from '../../native/Recordings';
import { refreshContacts, useContacts } from '../../store/contacts';
import { useTheme } from '../../theme';
import { searchContacts } from '../contacts/contactList';

/** "Yalnızca seçtiğim kişiler" modunda aramaları kaydedilecek kişiler. */
export function AutoRecordContactsScreen() {
  const { colors } = useTheme();
  const { t } = useI18n();
  const { status, contacts, phones } = useContacts();
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<ReadonlySet<number>>(new Set());

  useEffect(() => {
    Recordings.getAutoRecordContacts()
      .then(ids => setSelected(new Set(ids)))
      .catch(() => undefined);
  }, [contacts]);

  const rows = useMemo(
    () => (query.trim() ? searchContacts(contacts, phones, query) : contacts),
    [contacts, phones, query],
  );

  const mark = (id: number, on: boolean) =>
    setSelected(prev => {
      const next = new Set(prev);
      if (on) {
        next.add(id);
      } else {
        next.delete(id);
      }
      return next;
    });
  const toggle = (id: number) => {
    const on = !selected.has(id);
    mark(id, on);
    Recordings.setAutoRecordContact(id, on).catch(() => {
      mark(id, !on);
      Alert.alert(t('settings.recordContactFailed'));
    });
  };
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
        data={rows}
        extraData={selected}
        keyExtractor={item => String(item.id)}
        renderItem={({ item, index }) => {
          const checked = selected.has(item.id);
          return (
            <CardItem first={index === 0} last={index === rows.length - 1}>
              <Pressable
                accessibilityRole="checkbox"
                accessibilityLabel={item.name}
                accessibilityState={{ checked }}
                onPress={() => toggle(item.id)}
                style={styles.row}
              >
                <Avatar name={item.name} photo={item.photo} size={44} />
                <Text style={[styles.name, { color: colors.textPrimary }]} numberOfLines={1}>
                  {item.name}
                </Text>
                {checked && <Icon name="ic_check" color={colors.accent} size={24} />}
              </Pressable>
            </CardItem>
          );
        }}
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
