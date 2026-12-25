import React, { useEffect, useMemo, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { FEATURES } from '../../app/features';
import type { CallDetailProps } from '../../app/navigation';
import { CallLogNotice } from '../../components/CallLogNotice';
import { CallNotes } from '../../components/CallNotes';
import { HistoryRow } from '../../components/HistoryRow';
import { PersonHeader } from '../../components/PersonHeader';
import { QuickAction } from '../../components/QuickAction';
import { SectionTitle } from '../../components/SectionTitle';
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
      renderItem={({ item, index }) => (
        <HistoryRow entry={item} first={index === 0} last={index === entries.length - 1} />
      )}
      ListHeaderComponent={
        <>
          <PersonHeader
            name={name}
            photo={contacts.find(c => c.id === contactId)?.photo}
            title={name || formatPhone(number)}
            detail={name !== '' ? formatPhone(number) : undefined}
          />
          <View style={styles.actions}>
            <QuickAction icon="ic_call" label={t('call.call')} kind="call" onPress={() => call(number)} />
            <QuickAction icon="ic_message" label={t('call.message')} kind="message" onPress={() => message(number)} />
            {contactId > 0 ? (
              <QuickAction
                icon="ic_person"
                label={t('call.contact')}
                onPress={() => navigation.navigate('ContactDetail', { id: contactId })}
              />
            ) : (
              <QuickAction icon="ic_person_add" label={t('call.addContact')} onPress={() => addContact(number)} />
            )}
          </View>
          <CallNotes numbers={numbers} />
          {FEATURES.calls && <SectionTitle title={t('contacts.history')} />}
        </>
      }
      ListEmptyComponent={
        FEATURES.calls ? (
          <CallLogNotice status={status} emptyText={t('recents.empty')} onAllow={requestPermission} onRetry={reload} />
        ) : undefined
      }
      onEndReached={loadMore}
      onEndReachedThreshold={1}
    />
  );
}

const styles = StyleSheet.create({
  list: { flexGrow: 1, paddingBottom: 24 },
  actions: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingBottom: 8 },
});
