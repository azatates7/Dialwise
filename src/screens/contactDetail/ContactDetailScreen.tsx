import React, { useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { NavigationProp, useNavigation } from '@react-navigation/native';
import type { ContactDetailProps, RootStackParamList } from '../../app/navigation';
import { Avatar } from '../../components/Avatar';
import { CallLogNotice } from '../../components/CallLogNotice';
import { CallNotes } from '../../components/CallNotes';
import { HistoryRow } from '../../components/HistoryRow';
import { IconButton } from '../../components/IconButton';
import { Notice } from '../../components/Notice';
import { RecordingRow } from '../../components/RecordingRow';
import { useBlocking } from '../../hooks/UseBlocking';
import { useCallLog } from '../../hooks/UseCallLog';
import { usePhoneActions } from '../../hooks/UsePhoneActions';
import { useRecordingActions } from '../../hooks/UseRecordingActions';
import { useRecordings } from '../../hooks/UseRecordings';
import { useI18n } from '../../i18n';
import { formatPhone } from '../../native/CallControl';
import { ContactDetail, Contacts } from '../../native/Contacts';
import { useBlockedAmong } from '../../store/blockedNumbers';
import { useContacts } from '../../store/contacts';
import { useTheme } from '../../theme';

// Sayfada gösterilen kayıt sayısı; fazlası Kayıtlar ekranında açılır.
const MAX_RECORDINGS = 3;

/** Kişinin numaraları, ses kayıtları ve onunla yapılan aramalar. */
export function ContactDetailScreen({ route }: ContactDetailProps) {
  const { id } = route.params;
  const { colors } = useTheme();
  const { t } = useI18n();
  const { contacts } = useContacts();
  // undefined: yükleniyor, null: kişi yok (silinmiş veya birleştirilmiş olabilir).
  const [contact, setContact] = useState<ContactDetail | null | undefined>(undefined);

  // Sistem editöründe yapılan değişiklikler rehber yenilenince buraya da gelir.
  useEffect(() => {
    let active = true;
    Contacts.getById(id)
      .then(c => active && setContact(c))
      .catch(() => active && setContact(null));
    return () => {
      active = false;
    };
  }, [id, contacts]);

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      {contact === null && <Notice text={t('contacts.notFound')} />}
      {contact && <Detail contact={contact} />}
    </View>
  );
}

function Detail({ contact }: { contact: ContactDetail }) {
  const { colors } = useTheme();
  const { t } = useI18n();
  const { call, message, editContact } = usePhoneActions();
  const numbers = useMemo(() => contact.numbers.map(n => n.number), [contact]);
  const blocked = useBlockedAmong(numbers);
  const { block, unblock } = useBlocking();
  const { status, entries, loadMore, reload, requestPermission } = useCallLog({ numbers });

  return (
    <FlatList
      contentContainerStyle={styles.list}
      data={entries}
      keyExtractor={item => String(item.id)}
      renderItem={({ item }) => <HistoryRow entry={item} />}
      ListHeaderComponent={
        <>
          <View style={styles.header}>
            <Avatar name={contact.name} photo={contact.photo} size={96} />
            <Text style={[styles.name, { color: colors.textPrimary }]}>{contact.name}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('contacts.edit')}
              onPress={() => editContact(contact.id)}
              style={styles.edit}
            >
              <Text style={[styles.editText, { color: colors.accent }]}>{t('contacts.edit')}</Text>
            </Pressable>
          </View>
          <View style={[styles.numbers, { backgroundColor: colors.surface }]}>
            {contact.numbers.length === 0 && (
              <Text style={[styles.noNumber, { color: colors.textSecondary }]}>{t('contacts.noNumber')}</Text>
            )}
            {contact.numbers.map(({ number, label }) => {
              const isBlocked = blocked.has(number);
              return (
                <View key={number} style={styles.numberRow}>
                  <View style={styles.numberTexts}>
                    <Text style={[styles.number, { color: colors.textPrimary }]} numberOfLines={1} adjustsFontSizeToFit>
                      {formatPhone(number)}
                    </Text>
                    <Text style={{ color: isBlocked ? colors.callRed : colors.textSecondary }}>
                      {isBlocked ? `${label} · ${t('blocked.state')}` : label}
                    </Text>
                  </View>
                  <IconButton
                    icon="ic_block"
                    label={`${t(isBlocked ? 'blocked.unblock' : 'blocked.block')}, ${number}`}
                    color={isBlocked ? colors.callRed : colors.textSecondary}
                    onPress={() => (isBlocked ? unblock(number) : block(number, contact.name))}
                  />
                  <IconButton
                    icon="ic_call"
                    label={`${t('call.call')}, ${number}`}
                    color={colors.callGreen}
                    onPress={() => call(number)}
                  />
                  <IconButton
                    icon="ic_message"
                    label={`${t('call.message')}, ${number}`}
                    color={colors.accent}
                    onPress={() => message(number)}
                  />
                </View>
              );
            })}
          </View>
          <CallNotes numbers={numbers} />
          <ContactRecordings name={contact.name} numbers={numbers} />
          <Text style={[styles.section, { color: colors.textSecondary }]}>{t('contacts.history')}</Text>
        </>
      }
      ListEmptyComponent={
        <CallLogNotice
          status={status}
          emptyText={t('contacts.noHistory')}
          onAllow={requestPermission}
          onRetry={reload}
        />
      }
      onEndReached={loadMore}
      onEndReachedThreshold={1}
    />
  );
}

/** Bu kişinin son kayıtları. Kayıt yoksa bölüm görünmez. */
function ContactRecordings({ name, numbers }: { name: string; numbers: string[] }) {
  const { colors } = useTheme();
  const { t } = useI18n();
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();
  const { recordings } = useRecordings({ numbers });
  const { share, remove } = useRecordingActions();
  const [expandedId, setExpandedId] = useState<number | null>(null);
  if (recordings.length === 0) {
    return null;
  }
  return (
    <>
      <Text style={[styles.section, { color: colors.textSecondary }]}>{t('menu.records')}</Text>
      {recordings.slice(0, MAX_RECORDINGS).map(recording => (
        <RecordingRow
          key={recording.id}
          recording={recording}
          expanded={recording.id === expandedId}
          showDay
          onPress={id => setExpandedId(prev => (prev === id ? null : id))}
          onShare={share}
          onDelete={remove}
        />
      ))}
      {recordings.length > MAX_RECORDINGS && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('records.showAll')}
          onPress={() => navigation.navigate('Records', { numbers, title: name })}
          style={[styles.showAll, { backgroundColor: colors.surface }]}
        >
          <Text style={[styles.editText, { color: colors.accent }]}>{t('records.showAll')}</Text>
        </Pressable>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  list: { flexGrow: 1, paddingBottom: 24 },
  header: { alignItems: 'center', paddingHorizontal: 20, paddingTop: 12, paddingBottom: 12, gap: 8 },
  name: { fontSize: 28, fontWeight: '600', textAlign: 'center' },
  edit: { paddingHorizontal: 16, paddingVertical: 8 },
  editText: { fontSize: 16, fontWeight: '600' },
  numbers: { borderRadius: 24, marginHorizontal: 12, paddingVertical: 6 },
  numberRow: { flexDirection: 'row', alignItems: 'center', paddingLeft: 20, paddingRight: 8, minHeight: 64 },
  numberTexts: { flex: 1, gap: 2 },
  number: { fontSize: 18 },
  noNumber: { fontSize: 16, padding: 20 },
  showAll: { alignItems: 'center', paddingVertical: 14 },
  section: { fontSize: 14, fontWeight: '600', paddingHorizontal: 20, paddingTop: 20, paddingBottom: 8 },
});
