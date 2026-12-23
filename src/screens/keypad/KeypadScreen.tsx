import React, { useEffect, useMemo, useState } from 'react';
import { FlatList, Linking, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { NavigationProp, useNavigation } from '@react-navigation/native';
import type { RootStackParamList } from '../../app/navigation';
import { Header } from '../../components/Header';
import { Icon } from '../../components/Icon';
import { IconButton } from '../../components/IconButton';
import { usePhoneActions } from '../../hooks/UsePhoneActions';
import { useI18n } from '../../i18n';
import { CallControl, formatPhone } from '../../native/CallControl';
import { useContacts } from '../../store/contacts';
import { useSettings } from '../../store/settings';
import { useTheme } from '../../theme';
import { buildT9Index, digitsOf, isSavedNumber, KEYS, numberFromTelUrl, sanitizeNumber, searchT9 } from './t9';

const ROWS = [0, 3, 6, 9].map(i => KEYS.slice(i, i + 3));

export function KeypadScreen() {
  const { colors } = useTheme();
  const { t } = useI18n();
  const { keypadTones, speedDial } = useSettings();
  const { status, contacts, phones } = useContacts();
  const { call, addContact } = usePhoneActions();
  const [number, setNumber] = useDialedNumber();

  const index = useMemo(() => buildT9Index(contacts, phones), [contacts, phones]);
  const matches = useMemo(() => searchT9(index, number), [index, number]);
  const canAdd = status === 'ready' && digitsOf(number).length > 2 && !isSavedNumber(index, number);

  const add = (key: string) => setNumber(prev => prev + key);
  const longPress = (digit: string) => {
    if (digit === '0') {
      return () => add('+');
    }
    // Numara yazarken tuşa uzun basmak yanlışlıkla aramasın; atanmamış tuşta da ek işlem yok.
    const entry = number === '' ? speedDial[digit] : undefined;
    return entry && (() => call(entry.number));
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <Header title={t('tabs.keypad')} />

      <FlatList
        style={styles.suggestions}
        data={matches}
        keyExtractor={m => `${m.contactId}-${m.number}`}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${item.name}, ${item.number}`}
            onPress={() => setNumber(sanitizeNumber(item.number))}
            style={({ pressed }) => [styles.suggestion, pressed && { backgroundColor: colors.surfaceVariant }]}
          >
            <Text style={[styles.suggestionName, { color: colors.textPrimary }]} numberOfLines={1}>
              {item.name}
            </Text>
            <Text style={{ color: colors.textSecondary }}>{formatPhone(item.number)}</Text>
          </Pressable>
        )}
      />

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
                onPressIn={() => keypadTones && CallControl.playKeyTone(digit)}
                onPress={() => add(digit)}
                onLongPress={longPress(digit)}
                style={({ pressed }) => [styles.key, pressed && { backgroundColor: colors.surfaceVariant }]}
              >
                <Text allowFontScaling={false} style={[styles.digit, { color: colors.textPrimary }]}>
                  {digit}
                </Text>
                <Text allowFontScaling={false} style={[styles.letters, { color: colors.textSecondary }]}>
                  {letters}
                </Text>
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
    Linking.getInitialURL()
      .then(open)
      .catch(() => undefined);
    const sub = Linking.addEventListener('url', event => open(event.url));
    return () => sub.remove();
  }, [navigation, setNumber]);

  return state;
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  suggestions: { flex: 1 },
  suggestion: { paddingHorizontal: 20, paddingVertical: 10, gap: 2 },
  suggestionName: { fontSize: 17 },
  addContact: { alignSelf: 'center', paddingHorizontal: 16, paddingVertical: 6 },
  addContactText: { fontSize: 15, fontWeight: '600' },
  number: { height: 56, fontSize: 32, textAlign: 'center', paddingHorizontal: 20, paddingVertical: 0 },
  keys: { paddingHorizontal: 20, paddingBottom: 10, gap: 2 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around' },
  key: { width: 88, height: 62, borderRadius: 31, alignItems: 'center', justifyContent: 'center' },
  digit: { fontSize: 30, lineHeight: 36 },
  letters: { fontSize: 11, lineHeight: 14, letterSpacing: 1.5 },
  side: { width: 88, alignItems: 'center' },
  call: {
    width: 68,
    height: 68,
    borderRadius: 34,
    marginHorizontal: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dimmed: { opacity: 0.6 },
});
