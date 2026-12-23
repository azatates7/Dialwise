import React, { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AddField } from '../../components/AddField';
import { IconButton } from '../../components/IconButton';
import { useRejectMessages } from '../../hooks/UseRejectMessages';
import { useI18n } from '../../i18n';
import { updateSettings, useSettings } from '../../store/settings';
import { useTheme } from '../../theme';
import { settingStyles } from './SettingRows';

/** Mesajla reddetmede sunulan hazır SMS metinleri: ekleme, düzenleme, silme. */
export function RejectMessagesScreen() {
  const { colors } = useTheme();
  const { t } = useI18n();
  const messages = useRejectMessages();
  const customized = useSettings().rejectMessages !== null;
  const [text, setText] = useState('');
  /** Düzenlenen mesajın sırası; yeni mesaj yazılıyorsa null. */
  const [editing, setEditing] = useState<number | null>(null);

  const edit = (index: number | null) => {
    setEditing(index);
    setText(index === null ? '' : messages[index]);
  };
  const submit = () => {
    const message = text.trim();
    updateSettings({
      rejectMessages: editing === null ? [...messages, message] : messages.map((m, i) => (i === editing ? message : m)),
    });
    edit(null);
  };
  const remove = (index: number) => {
    updateSettings({ rejectMessages: messages.filter((_, i) => i !== index) });
    edit(null);
  };
  const reset = () =>
    Alert.alert(t('reject.resetConfirm'), t('reject.resetDetail'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('reject.resetApply'),
        style: 'destructive',
        onPress: () => {
          updateSettings({ rejectMessages: null });
          edit(null);
        },
      },
    ]);

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={[styles.info, { color: colors.textSecondary }]}>{t('reject.info')}</Text>
      <AddField
        value={text}
        onChange={setText}
        placeholder={t(editing === null ? 'reject.new' : 'reject.edit')}
        action={t(editing === null ? 'blocked.add' : 'common.save')}
        onSubmit={submit}
        maxLength={300}
      />
      <View style={[settingStyles.card, styles.list, { backgroundColor: colors.surface }]}>
        {messages.length === 0 && (
          <Text style={[styles.empty, { color: colors.textSecondary }]}>{t('reject.none')}</Text>
        )}
        {messages.map((message, i) => (
          <View key={`${i}-${message}`} style={styles.row}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${t('reject.edit')}, ${message}`}
              accessibilityState={{ selected: editing === i }}
              onPress={() => edit(editing === i ? null : i)}
              style={styles.message}
            >
              <Text style={[styles.text, { color: editing === i ? colors.accent : colors.textPrimary }]}>
                {message}
              </Text>
            </Pressable>
            <IconButton
              icon="ic_delete"
              label={`${t('blocked.remove')}, ${message}`}
              color={colors.textSecondary}
              onPress={() => remove(i)}
            />
          </View>
        ))}
      </View>
      {customized && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('reject.reset')}
          onPress={reset}
          style={styles.reset}
        >
          <Text style={[styles.resetText, { color: colors.accent }]}>{t('reject.reset')}</Text>
        </Pressable>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: 32 },
  info: { fontSize: 15, lineHeight: 21, paddingHorizontal: 24, paddingTop: 8, paddingBottom: 16 },
  list: { marginHorizontal: 12, marginTop: 16 },
  empty: { fontSize: 16, padding: 20 },
  row: { flexDirection: 'row', alignItems: 'center', paddingRight: 8 },
  message: { flex: 1, minHeight: 60, justifyContent: 'center', paddingLeft: 20, paddingRight: 12, paddingVertical: 8 },
  text: { fontSize: 16, lineHeight: 22 },
  reset: { alignItems: 'center', paddingVertical: 18 },
  resetText: { fontSize: 16, fontWeight: '600' },
});
