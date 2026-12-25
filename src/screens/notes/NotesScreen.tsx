import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, SectionList, StyleSheet, Text, View } from 'react-native';
import { NavigationProp, useFocusEffect, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { RootStackParamList } from '../../app/navigation';
import { Avatar } from '../../components/Avatar';
import { CardItem } from '../../components/CardItem';
import { Icon } from '../../components/Icon';
import { IconButton } from '../../components/IconButton';
import { Notice } from '../../components/Notice';
import { SearchField } from '../../components/SearchField';
import { SectionTitle } from '../../components/SectionTitle';
import { useNoteDeletion } from '../../hooks/UseNoteDeletion';
import { usePhoneActions } from '../../hooks/UsePhoneActions';
import { usePhotos } from '../../hooks/UsePhotos';
import { formatTime, useI18n } from '../../i18n';
import { formatPhone } from '../../native/CallControl';
import { Contacts } from '../../native/Contacts';
import { FollowUps, NoteWithPerson } from '../../native/FollowUps';
import { useTheme } from '../../theme';
import { searchable } from '../contacts/contactList';
import { groupByDay, tail } from '../recents/callLogView';

/** Notlarım: tüm kişilerin notları, yeniden eskiye. Nota dokununca kişinin sayfası açılır. */
export function NotesScreen() {
  const { colors } = useTheme();
  const { t, lang } = useI18n();
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();
  const insets = useSafeAreaInsets();
  const deleteNote = useNoteDeletion();
  const { call } = usePhoneActions();
  const photos = usePhotos();
  // null: yükleniyor.
  const [notes, setNotes] = useState<NoteWithPerson[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState('');

  const read = useCallback(() => {
    FollowUps.listAllNotes()
      .then(next => {
        setNotes(next);
        setFailed(false);
      })
      .catch(() => setFailed(true));
  }, []);
  useFocusEffect(
    useCallback(() => {
      read();
      const sub = FollowUps.onChanged(read);
      return () => sub.remove();
    }, [read]),
  );

  const sections = useMemo(() => {
    const text = searchable(query.trim());
    const found = (notes ?? []).filter(n => searchable(`${n.name} ${n.number} ${n.text}`).includes(text));
    return groupByDay(found, new Date(), lang, { today: t('common.today'), yesterday: t('common.yesterday') });
  }, [notes, query, lang, t]);

  const open = async ({ number, name }: NoteWithPerson) => {
    const id = await Contacts.findByNumber(number).catch(() => 0);
    if (id > 0) {
      navigation.navigate('ContactDetail', { id });
    } else {
      navigation.navigate('CallDetail', { number, name });
    }
  };

  const empty = failed ? (
    <Notice text={t('notes.error')} action={t('common.retry')} onAction={read} />
  ) : notes ? (
    <Notice text={t(query.trim() ? 'common.noResults' : 'notes.empty')} />
  ) : undefined;

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <SearchField
        value={query}
        onChange={setQuery}
        placeholder={notes && notes.length > 1 ? t('notes.searchIn', { count: notes.length }) : undefined}
      />
      <SectionList
        sections={sections}
        keyExtractor={note => String(note.id)}
        renderItem={({ item }) => {
          const who = item.name || formatPhone(item.number);
          return (
            <CardItem first last style={styles.card}>
              <View style={styles.person}>
                <Avatar name={item.name} photo={photos.get(tail(item.number))} size={38} />
                <View style={styles.texts}>
                  <Text style={[styles.name, { color: colors.textPrimary }]} numberOfLines={1}>
                    {who}
                  </Text>
                  <Text style={{ color: colors.textSecondary }}>{formatTime(new Date(item.date), lang)}</Text>
                </View>
                <IconButton
                  icon="ic_call"
                  label={`${t('call.call')}, ${who}`}
                  color={colors.callGreen}
                  onPress={() => call(item.number)}
                />
                <IconButton
                  icon="ic_delete"
                  label={`${t('followUp.deleteNote')}, ${item.text}`}
                  color={colors.textSecondary}
                  onPress={() => deleteNote(item.id)}
                />
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${who}, ${item.text}`}
                onPress={() => open(item)}
                style={({ pressed }) => pressed && styles.pressed}
              >
                <Text style={[styles.text, { color: colors.textPrimary }]}>{item.text}</Text>
              </Pressable>
            </CardItem>
          );
        }}
        renderSectionHeader={({ section }) => <SectionTitle title={section.title} />}
        stickySectionHeadersEnabled={false}
        ListEmptyComponent={empty}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.list}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('notes.add')}
        onPress={() => navigation.navigate('NotePick')}
        style={({ pressed }) => [
          styles.add,
          { backgroundColor: colors.accent, bottom: insets.bottom + 24 },
          pressed && styles.pressed,
        ]}
      >
        <Icon name="ic_add" color={colors.onAccent} size={24} />
        <Text style={[styles.addText, { color: colors.onAccent }]}>{t('notes.add')}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingTop: 4 },
  // Son not "Not ekle" düğmesinin altında kalmasın.
  list: { flexGrow: 1, paddingBottom: 104 },
  card: { marginBottom: 10 },
  person: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 16, paddingRight: 4, paddingTop: 8 },
  texts: { flex: 1, gap: 1 },
  name: { fontSize: 16, fontWeight: '600' },
  text: { fontSize: 17, lineHeight: 24, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 16 },
  add: {
    position: 'absolute',
    right: 20,
    height: 54,
    borderRadius: 27,
    elevation: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingLeft: 20,
    paddingRight: 24,
  },
  addText: { fontSize: 16, fontWeight: '600' },
  pressed: { opacity: 0.6 },
});
