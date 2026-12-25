import React, { useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { NavigationProp, useNavigation } from '@react-navigation/native';
import { FEATURES } from '../../app/features';
import type { ContactDetailProps, RootStackParamList } from '../../app/navigation';
import { CallLogNotice } from '../../components/CallLogNotice';
import { CallNotes } from '../../components/CallNotes';
import { CardItem } from '../../components/CardItem';
import { HistoryRow } from '../../components/HistoryRow';
import { IconButton } from '../../components/IconButton';
import { Notice } from '../../components/Notice';
import { PersonHeader } from '../../components/PersonHeader';
import { QuickAction } from '../../components/QuickAction';
import { RecordingRow } from '../../components/RecordingRow';
import { SectionTitle } from '../../components/SectionTitle';
import { useBlocking } from '../../hooks/UseBlocking';
import { useCallLog } from '../../hooks/UseCallLog';
import { usePhoneActions } from '../../hooks/UsePhoneActions';
import { useRecordingActions } from '../../hooks/UseRecordingActions';
import { useRecordings } from '../../hooks/UseRecordings';
import { useI18n, useWhen } from '../../i18n';
import { formatPhone } from '../../native/CallControl';
import { ContactDetail, Contacts } from '../../native/Contacts';
import { ContactEditor, ContactCard } from '../../native/ContactEditor';
import { useBlockedAmong } from '../../store/blockedNumbers';
import { useContacts } from '../../store/contacts';
import { useTheme } from '../../theme';
import { ContactInfo } from './ContactInfo';
import { useContactMenu } from './useContactMenu';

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

  // Numaralar hemen, geri kalan bilgiler ayrıca okunur; biri okunamazsa sayfa yine açılır.
  const [card, setCard] = useState<ContactCard | null>(null);

  // Yapılan değişiklikler rehber yenilenince buraya da gelir.
  useEffect(() => {
    let active = true;
    Contacts.getById(id)
      .then(c => active && setContact(c))
      .catch(() => active && setContact(null));
    ContactEditor.getCard(id)
      .then(c => active && setCard(c))
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [id, contacts]);

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      {contact === null && <Notice text={t('contacts.notFound')} />}
      {contact && <Detail contact={contact} card={card} addNote={route.params.addNote} />}
    </View>
  );
}

type DetailProps = { contact: ContactDetail; card: ContactCard | null; addNote?: boolean };

function Detail({ contact, card, addNote }: DetailProps) {
  const { colors } = useTheme();
  const { t } = useI18n();
  const when = useWhen();
  const { call, message, callAny, messageAny, editContact, shareContact, setFavorite } = usePhoneActions();
  const numbers = useMemo(() => contact.numbers.map(n => n.number), [contact]);
  const blocked = useBlockedAmong(numbers);
  const { block, unblock } = useBlocking();
  const { status, entries, loadMore, reload, requestPermission } = useCallLog({ numbers });
  const openMenu = useContactMenu(contact);
  const lastTalk = entries.find(e => e.duration > 0);

  return (
    <FlatList
      contentContainerStyle={styles.list}
      data={entries}
      keyExtractor={item => String(item.id)}
      renderItem={({ item, index }) => (
        <HistoryRow entry={item} first={index === 0} last={index === entries.length - 1} />
      )}
      ListHeaderComponent={
        <>
          <PersonHeader
            name={contact.name}
            photo={contact.photo}
            title={contact.name}
            detail={lastTalk && t('contacts.lastTalk', { when: when(lastTalk.date) })}
          >
            <IconButton
              icon={contact.starred ? 'ic_star' : 'ic_star_outline'}
              label={t(contact.starred ? 'contacts.removeFavorite' : 'contacts.addFavorite')}
              color={contact.starred ? colors.accent : colors.textSecondary}
              onPress={() => setFavorite(contact.id, !contact.starred)}
            />
            <IconButton icon="ic_more" label={t('menu.more')} color={colors.textPrimary} onPress={openMenu} />
          </PersonHeader>
          <View style={styles.actions}>
            {numbers.length > 0 && (
              <>
                <QuickAction icon="ic_call" label={t('call.call')} kind="call" onPress={() => callAny(numbers)} />
                <QuickAction
                  icon="ic_message"
                  label={t('call.message')}
                  kind="message"
                  onPress={() => messageAny(numbers)}
                />
                <QuickAction icon="ic_share" label={t('share.title')} onPress={() => shareContact(contact)} />
              </>
            )}
            <QuickAction icon="ic_edit" label={t('contacts.edit')} onPress={() => editContact(contact.id)} />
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
                  {FEATURES.calls && (
                    <IconButton
                      icon="ic_block"
                      label={`${t(isBlocked ? 'blocked.unblock' : 'blocked.block')}, ${number}`}
                      color={isBlocked ? colors.callRed : colors.textSecondary}
                      onPress={() => (isBlocked ? unblock(number) : block(number, contact.name))}
                    />
                  )}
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
          {card && <ContactInfo card={card} />}
          <CallNotes numbers={numbers} startAdding={addNote} />
          <ContactRecordings name={contact.name} numbers={numbers} />
          {FEATURES.calls && <SectionTitle title={t('contacts.history')} />}
        </>
      }
      ListEmptyComponent={
        FEATURES.calls ? (
          <CallLogNotice
            status={status}
            emptyText={t('contacts.noHistory')}
            onAllow={requestPermission}
            onRetry={reload}
          />
        ) : undefined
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
  const { remove } = useRecordingActions();
  const [expandedId, setExpandedId] = useState<number | null>(null);
  if (recordings.length === 0) {
    return null;
  }
  const shown = recordings.slice(0, MAX_RECORDINGS);
  const more = recordings.length > MAX_RECORDINGS;
  return (
    <>
      <SectionTitle title={t('menu.records')} />
      {shown.map((recording, i) => (
        <RecordingRow
          key={recording.id}
          recording={recording}
          first={i === 0}
          last={i === shown.length - 1 && !more}
          expanded={recording.id === expandedId}
          showDay
          onPress={id => setExpandedId(prev => (prev === id ? null : id))}
          onDelete={remove}
        />
      ))}
      {more && (
        <CardItem first={false} last>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('records.showAll')}
            onPress={() => navigation.navigate('Records', { numbers, title: name })}
            style={styles.showAll}
          >
            <Text style={[styles.showAllText, { color: colors.accent }]}>{t('records.showAll')}</Text>
          </Pressable>
        </CardItem>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  list: { flexGrow: 1, paddingBottom: 24 },
  actions: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingBottom: 18 },
  numbers: { borderRadius: 24, marginHorizontal: 12, paddingVertical: 6 },
  numberRow: { flexDirection: 'row', alignItems: 'center', paddingLeft: 20, paddingRight: 8, minHeight: 64 },
  numberTexts: { flex: 1, gap: 2 },
  number: { fontSize: 18 },
  noNumber: { fontSize: 16, padding: 20 },
  showAll: { alignItems: 'center', paddingVertical: 14 },
  showAllText: { fontSize: 16, fontWeight: '600' },
});
