import React, { useCallback, useState } from 'react';
import { Alert, StyleSheet, Text, ToastAndroid, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { dayHeader, formatTime, useI18n } from '../i18n';
import { CallbackReminder, CallNote, FollowUps } from '../native/FollowUps';
import { useTheme } from '../theme';
import { IconButton } from './IconButton';

/** Bu numaralarla yapılan aramaların notları ve bekleyen hatırlatmaları. İkisi de yoksa görünmez. */
export function CallNotes({ numbers }: { numbers: string[] }) {
  const { colors } = useTheme();
  const { t, lang } = useI18n();
  const [notes, setNotes] = useState<CallNote[]>([]);
  const [reminders, setReminders] = useState<CallbackReminder[]>([]);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      const read = () => {
        Promise.all([FollowUps.listNotes(numbers), FollowUps.listReminders(numbers)])
          .then(([nextNotes, nextReminders]) => {
            if (active) {
              setNotes(nextNotes);
              setReminders(nextReminders);
            }
          })
          .catch(() => undefined);
      };
      read();
      const sub = FollowUps.onChanged(read);
      return () => {
        active = false;
        sub.remove();
      };
    }, [numbers]),
  );

  if (notes.length === 0 && reminders.length === 0) {
    return null;
  }
  const when = (ms: number) => {
    const date = new Date(ms);
    const labels = { today: t('common.today'), yesterday: t('common.yesterday') };
    return `${dayHeader(date, new Date(), lang, labels)}, ${formatTime(date, lang)}`;
  };
  const run = (action: Promise<void>) => {
    action.catch(() => ToastAndroid.show(t('followUp.failed'), ToastAndroid.SHORT));
  };
  const confirmDelete = (id: number) =>
    Alert.alert(t('followUp.deleteConfirm'), t('records.deleteDetail'), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('records.delete'), style: 'destructive', onPress: () => run(FollowUps.deleteNote(id)) },
    ]);

  return (
    <>
      <Text style={[styles.section, { color: colors.textSecondary }]}>{t('followUp.notes')}</Text>
      <View style={[styles.card, { backgroundColor: colors.surface }]}>
        {reminders.map(({ id, date }) => (
          <View key={`r${id}`} style={styles.row}>
            <View style={styles.texts}>
              <Text style={[styles.title, { color: colors.accent }]}>{t('followUp.reminder')}</Text>
              <Text style={{ color: colors.textSecondary }}>{when(date)}</Text>
            </View>
            <IconButton
              icon="ic_close"
              label={`${t('followUp.cancelReminder')}, ${when(date)}`}
              color={colors.textSecondary}
              onPress={() => run(FollowUps.cancelReminder(id))}
            />
          </View>
        ))}
        {notes.map(({ id, text, date }) => (
          <View key={id} style={styles.row}>
            <View style={styles.texts}>
              <Text selectable style={[styles.title, { color: colors.textPrimary }]}>
                {text}
              </Text>
              <Text style={{ color: colors.textSecondary }}>{when(date)}</Text>
            </View>
            <IconButton
              icon="ic_delete"
              label={`${t('followUp.deleteNote')}, ${text}`}
              color={colors.textSecondary}
              onPress={() => confirmDelete(id)}
            />
          </View>
        ))}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  section: { fontSize: 14, fontWeight: '600', paddingHorizontal: 20, paddingTop: 20, paddingBottom: 8 },
  card: { borderRadius: 24, marginHorizontal: 12, paddingVertical: 4 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 60,
    paddingLeft: 20,
    paddingRight: 8,
    paddingVertical: 8,
  },
  texts: { flex: 1, gap: 2 },
  title: { fontSize: 16 },
});
