import React, { useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { NavigationProp, useNavigation } from '@react-navigation/native';
import { FEATURES } from '../../app/features';
import type { RootStackParamList } from '../../app/navigation';
import { CardItem } from '../../components/CardItem';
import { Header } from '../../components/Header';
import { Icon } from '../../components/Icon';
import { IconButton } from '../../components/IconButton';
import { PersonRow } from '../../components/PersonRow';
import { SectionTitle } from '../../components/SectionTitle';
import { useCallEntries } from '../../hooks/UseCallEntries';
import { usePhoneActions } from '../../hooks/UsePhoneActions';
import { usePhotos } from '../../hooks/UsePhotos';
import { useI18n, useWhen } from '../../i18n';
import { CallControl, formatPhone } from '../../native/CallControl';
import { Links } from '../../native/Links';
import { useContacts } from '../../store/contacts';
import { useSettings } from '../../store/settings';
import { useTheme } from '../../theme';
import { latestPeople, tail } from '../recents/callLogView';
import { buildT9Index, digitsOf, isSavedNumber, KEYS, numberFromTelUrl, sanitizeNumber, searchT9 } from './t9';

/** Son arananlar'da gösterilen kişi ve onlar için bakılan arama sayısı. */
const RECENT_PEOPLE = 2;
const RECENT_CALLS = 30;
const ROWS = [0, 3, 6, 9].map(i => KEYS.slice(i, i + 3));

export function KeypadScreen() {
  const { colors } = useTheme();
  const { t } = useI18n();
  const { keypadTones, speedDial } = useSettings();
  const { status, contacts, phones } = useContacts();
  const { call, callVoicemail, addContact } = usePhoneActions();
  const [number, setNumber] = useDialedNumber();

  const index = useMemo(() => buildT9Index(contacts, phones), [contacts, phones]);
  const matches = useMemo(() => searchT9(index, number), [index, number]);
  const outgoing = useCallEntries(true, RECENT_CALLS, 'outgoing');
  const recent = useMemo(() => latestPeople(outgoing, RECENT_PEOPLE), [outgoing]);
  const when = useWhen();
  const photos = usePhotos();
  const canAdd = status === 'ready' && digitsOf(number).length > 2 && !isSavedNumber(index, number);

  const add = (key: string) => setNumber(prev => prev + key);
  const longPress = (digit: string) => {
    if (digit === '0') {
      return () => add('+');
    }
    // Dahili numara: virgül kısa bekler, noktalı virgül göndermeden önce sorar.
    if (digit === '*' || digit === '#') {
      return number === '' ? undefined : () => add(digit === '*' ? ',' : ';');
    }
    if (digit === '1') {
      return FEATURES.calls && number === '' ? callVoicemail : undefined;
    }
    // Numara yazarken tuşa uzun basmak yanlışlıkla aramasın; atanmamış tuşta da ek işlem yok.
    const entry = number === '' ? speedDial[digit] : undefined;
    return entry && (() => call(entry.number));
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <Header title={t('tabs.keypad')} />

      {number === '' && recent.length > 0 ? (
        <ScrollView style={styles.suggestions}>
          <SectionTitle title={t('keypad.recent')} />
          {recent.map((entry, i) => (
            <CardItem key={entry.id} first={i === 0} last={i === recent.length - 1}>
              <PersonRow
                name={entry.name}
                photo={photos.get(tail(entry.number))}
                title={entry.name || formatPhone(entry.number)}
                detail={when(entry.date)}
                onPress={() => setNumber(sanitizeNumber(entry.number))}
                onCall={() => call(entry.number)}
              />
            </CardItem>
          ))}
        </ScrollView>
      ) : (
        <FlatList
          style={styles.suggestions}
          contentContainerStyle={styles.matches}
          data={matches}
          keyExtractor={m => `${m.contactId}-${m.number}`}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item, index: i }) => (
            <CardItem first={i === 0} last={i === matches.length - 1}>
              <PersonRow
                name={item.name}
                photo={photos.get(tail(item.number))}
                title={item.name}
                detail={formatPhone(item.number)}
                onPress={() => setNumber(sanitizeNumber(item.number))}
                onCall={() => call(item.number)}
              />
            </CardItem>
          )}
        />
      )}

      {canAdd && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('call.addContact')}
          onPress={() => addContact(number)}
          style={styles.addContact}
        >
          <Text style={[styles.addContactText, { color: colors.accent }]}>{t('call.addContact')}</Text>
        </Pressable>
      )}
      {/* Klavye açılmaz; alan yalnızca yapıştırma için düzenlenebilir. */}
      <TextInput
        accessibilityLabel={t('keypad.number')}
        value={formatPhone(number)}
        onChangeText={text => setNumber(sanitizeNumber(text))}
        showSoftInputOnFocus={false}
        caretHidden
        style={[styles.number, { color: colors.textPrimary }]}
      />

      <View style={styles.keys}>
        {ROWS.map(row => (
          <View key={row[0].digit} style={styles.row}>
            {row.map(({ digit, letters }) => (
              <Pressable
                key={digit}
                accessibilityRole="button"
                accessibilityLabel={digit}
                accessibilityHint={
                  FEATURES.calls && digit === '1' && number === '' ? t('keypad.voicemailHint') : undefined
                }
                onPressIn={() => keypadTones && CallControl.playKeyTone(digit)}
                onPress={() => add(digit)}
                onLongPress={longPress(digit)}
                style={({ pressed }) => [
                  styles.key,
                  { backgroundColor: pressed ? colors.surfaceVariant : colors.surface },
                ]}
              >
                <Text allowFontScaling={false} style={[styles.digit, { color: colors.textPrimary }]}>
                  {digit}
                </Text>
                {FEATURES.calls && digit === '1' ? (
                  <Icon name="ic_voicemail" color={colors.textSecondary} size={14} />
                ) : (
                  <Text allowFontScaling={false} style={[styles.letters, { color: colors.textSecondary }]}>
                    {letters}
                  </Text>
                )}
              </Pressable>
            ))}
          </View>
        ))}
        <View style={styles.row}>
          <View style={styles.side} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('call.call')}
            disabled={number === ''}
            onPress={() => call(number)}
            style={({ pressed }) => [
              styles.call,
              { backgroundColor: colors.callGreen },
              (pressed || number === '') && styles.dimmed,
            ]}
          >
            <Icon name="ic_call" color={colors.onAccent} size={30} />
          </Pressable>
          <View style={styles.side}>
            {number !== '' && (
              <IconButton
                icon="ic_backspace"
                label={t('keypad.delete')}
                color={colors.textSecondary}
                onPress={() => setNumber(prev => prev.slice(0, -1))}
                onLongPress={() => setNumber('')}
              />
            )}
          </View>
        </View>
      </View>
    </View>
  );
}

/** Yazılan numara. Başka uygulamadan tel: bağlantısıyla gelinirse numara doldurulur ama aranmaz. */
function useDialedNumber() {
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();
  const state = useState('');
  const setNumber = state[1];

  useEffect(() => {
    const open = (url: string | null | undefined) => {
      const dialed = numberFromTelUrl(url);
      if (dialed !== null) {
        setNumber(dialed);
        // pop: Ayarlar gibi bir ekran açıksa sekmelerin ikinci kopyası açılmasın, ona dönülsün.
        navigation.navigate('Tabs', { screen: 'Keypad' }, { pop: true });
      }
    };
    Links.getInitial()
      .then(open)
      .catch(() => undefined);
    const sub = Links.onUrl(open);
    return () => sub.remove();
  }, [navigation, setNumber]);

  return state;
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  suggestions: { flex: 1 },
  matches: { paddingTop: 8 },
  addContact: { alignSelf: 'center', paddingHorizontal: 16, paddingVertical: 6 },
  addContactText: { fontSize: 15, fontWeight: '600' },
  number: { height: 56, fontSize: 32, textAlign: 'center', paddingHorizontal: 20, paddingVertical: 0 },
  keys: { paddingBottom: 12, gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 24 },
  key: { width: 84, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center' },
  digit: { fontSize: 27, lineHeight: 32 },
  letters: { fontSize: 11, lineHeight: 14, letterSpacing: 1.5 },
  side: { width: 60, alignItems: 'center' },
  call: {
    width: 150,
    height: 58,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dimmed: { opacity: 0.6 },
});
