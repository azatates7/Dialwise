import React, { useEffect, useMemo, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import type { CallDetailProps } from '../../app/navigation';
import { ActionButton } from '../../components/ActionButton';
import { CallLogNotice } from '../../components/CallLogNotice';
import { CallNotes } from '../../components/CallNotes';
import { HistoryRow } from '../../components/HistoryRow';
import { useCallLog } from '../../hooks/UseCallLog';
import { usePhoneActions } from '../../hooks/UsePhoneActions';
import { useI18n } from '../../i18n';
import { formatPhone } from '../../native/CallControl';
import { Contacts } from '../../native/Contacts';
import { useContacts } from '../../store/contacts';
import { useTheme } from '../../theme';

/** Bir numarayla yapılan tüm aramalar. Kayıtlıysa kişiye gider, değilse kişilere eklenebilir. */
export function CallDetailScreen({ route, navigation }: CallDetailProps) {
  const { number } = route.params;
  const { colors } = useTheme();
  const { t } = useI18n();
  const numbers = useMemo(() => [number], [number]);
  const { status, entries, loadMore, reload, requestPermission } = useCallLog({ numbers });
  const { call, message, addContact } = usePhoneActions();
  const { contacts } = useContacts();
  const [contactId, setContactId] = useState(0);

  // Rehber değişince (örneğin numara az önce kaydedildiyse) yeniden bakılır.
  useEffect(() => {
    let active = true;
    Contacts.findByNumber(number)
      .then(id => active && setContactId(id))
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [number, contacts]);

  const name = entries[0]?.name ?? route.params.name;

  return (
    <FlatList
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.list}
      data={entries}
      keyExtractor={item => String(item.id)}
      renderItem={({ item }) => <HistoryRow entry={item} />}
      ListHeaderComponent={
        <>
          <View style={styles.header}>
            <Text style={[styles.title, { color: colors.textPrimary }]}>{name || formatPhone(number)}</Text>
            {name !== '' && <Text style={[styles.number, { color: colors.textSecondary }]}>{formatPhone(number)}</Text>}
            <View style={[styles.actions, { backgroundColor: colors.surface }]}>
              <ActionButton
                icon="ic_call"
                label={t('call.call')}
                color={colors.callGreen}
                onPress={() => call(number)}
              />
              <ActionButton
                icon="ic_message"
                label={t('call.message')}
                color={colors.accent}
                onPress={() => message(number)}
              />
              {contactId > 0 ? (
                <ActionButton
                  icon="ic_person"
                  label={t('call.contact')}
                  color={colors.textSecondary}
                  onPress={() => navigation.navigate('ContactDetail', { id: contactId })}
                />
              ) : (
                <ActionButton
                  icon="ic_person_add"
                  label={t('call.addContact')}
                  color={colors.textSecondary}
                  onPress={() => addContact(number)}
                />
              )}
            </View>
          </View>
          <CallNotes numbers={numbers} />
        </>
      }
      ListEmptyComponent={
        <CallLogNotice status={status} emptyText={t('recents.empty')} onAllow={requestPermission} onRetry={reload} />
      }
      onEndReached={loadMore}
      onEndReachedThreshold={1}
    />
  );
}

const styles = StyleSheet.create({
  list: { flexGrow: 1, paddingBottom: 24 },
  header: { alignItems: 'center', paddingHorizontal: 20, paddingTop: 24, paddingBottom: 20 },
  title: { fontSize: 28, fontWeight: '600', textAlign: 'center' },
  number: { fontSize: 16, marginTop: 4 },
  actions: { flexDirection: 'row', alignSelf: 'stretch', borderRadius: 24, marginTop: 20 },
});
