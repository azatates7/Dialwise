import React, { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useNoteDeletion } from '../hooks/UseNoteDeletion';
import { useI18n, useWhen } from '../i18n';
import { CallbackReminder, CallNote, FollowUps } from '../native/FollowUps';
import { Toast } from '../native/Toast';
import { useTheme } from '../theme';
import { Icon } from './Icon';
import { IconButton } from './IconButton';
import { SectionTitle } from './SectionTitle';

/** Bu numaralarla yapılan aramaların notları ve bekleyen hatırlatmaları. startAdding: not yazma alanı açık gelir. */
export function CallNotes({ numbers, startAdding = false }: { numbers: string[]; startAdding?: boolean }) {
  const { colors } = useTheme();
  const { t } = useI18n();
  const when = useWhen();
  const [notes, setNotes] = useState<CallNote[]>([]);
  const [reminders, setReminders] = useState<CallbackReminder[]>([]);
  const deleteNote = useNoteDeletion();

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

  if (numbers.length === 0) {
    return null;
  }
  const run = (action: Promise<void>) => {
    action.catch(() => Toast.show(t('followUp.failed'), Toast.SHORT));
  };
  return (
    <>
      <SectionTitle title={t('followUp.notes')} />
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
              onPress={() => deleteNote(id)}
            />
          </View>
        ))}
        <NewNote number={numbers[0]} open={startAdding} />
      </View>
    </>
  );
}

/** "Not ekle": dokununca yazma alanı açılır. */
function NewNote({ number, open }: { number: string; open: boolean }) {
  const { colors } = useTheme();
  const { t } = useI18n();
  // null: alan kapalı.
  const [text, setText] = useState<string | null>(open ? '' : null);
  const [saving, setSaving] = useState(false);

  if (text === null) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('notes.add')}
        onPress={() => setText('')}
        style={({ pressed }) => [styles.row, styles.add, pressed && styles.dimmed]}
      >
        <Icon name="ic_add" color={colors.accent} size={22} />
        <Text style={[styles.title, { color: colors.accent }]}>{t('notes.add')}</Text>
      </Pressable>
    );
  }
  const save = async () => {
    setSaving(true);
    try {
      await FollowUps.save(number, text.trim(), null);
      setText(null);
    } catch {
      // Yazılan kaybolmasın: alan açık kalır.
      Toast.show(t('followUp.failed'), Toast.SHORT);
    } finally {
      setSaving(false);
    }
  };
  const disabled = saving || text.trim() === '';
  return (
    <View style={styles.editor}>
      <TextInput
        accessibilityLabel={t('notes.add')}
        value={text}
        onChangeText={setText}
        placeholder={t('notes.placeholder')}
        placeholderTextColor={colors.textSecondary}
        autoFocus
        multiline
        maxLength={1000}
        style={[styles.input, { color: colors.textPrimary, backgroundColor: colors.surfaceVariant }]}
      />
      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.cancel')}
          onPress={() => setText(null)}
          style={styles.action}
        >
          <Text style={[styles.actionText, { color: colors.textSecondary }]}>{t('common.cancel')}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.save')}
          accessibilityState={{ disabled }}
          disabled={disabled}
          onPress={save}
          style={[styles.action, disabled && styles.dimmed]}
        >
          <Text style={[styles.actionText, { color: colors.accent }]}>{t('common.save')}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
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
  add: { gap: 12 },
  editor: { paddingHorizontal: 12, paddingTop: 8 },
  input: { minHeight: 80, maxHeight: 180, borderRadius: 18, padding: 14, fontSize: 16, textAlignVertical: 'top' },
  actions: { flexDirection: 'row', justifyContent: 'flex-end' },
  action: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 14 },
  actionText: { fontSize: 16, fontWeight: '600' },
  dimmed: { opacity: 0.5 },
});
