import React, { useEffect, useState } from 'react';
import { BackHandler, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AddField } from '../../components/AddField';
import { IconButton } from '../../components/IconButton';
import { useRejectMessages } from '../../hooks/UseRejectMessages';
import { useI18n } from '../../i18n';
import { CallControl } from '../../native/CallControl';
import { useTheme } from '../../theme';

/** Hazır mesaja dokununca veya "Diğer" alanına yazılan gönderilince arama reddedilir. */
export function RejectWithMessage({ callId, onClose }: { callId: string; onClose: () => void }) {
  const { colors } = useTheme();
  const { t } = useI18n();
  const messages = useRejectMessages();
  const [own, setOwn] = useState('');
  const send = (message: string) => CallControl.rejectWithMessage(callId, message);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => sub.remove();
  }, [onClose]);

  return (
    <KeyboardAvoidingView behavior="padding">
      <View style={[styles.sheet, { backgroundColor: colors.surface }]}>
        <View style={styles.header}>
          <Text accessibilityRole="header" style={[styles.title, { color: colors.textPrimary }]}>
            {t('reject.action')}
          </Text>
          <IconButton icon="ic_close" label={t('common.close')} color={colors.textSecondary} onPress={onClose} />
        </View>
        <ScrollView style={styles.messages} keyboardShouldPersistTaps="handled">
          {messages.map((message, i) => (
            <Pressable
              key={`${i}-${message}`}
              accessibilityRole="button"
              accessibilityLabel={message}
              onPress={() => send(message)}
              style={({ pressed }) => [styles.ready, pressed && { backgroundColor: colors.surfaceVariant }]}
            >
              <Text style={[styles.readyText, { color: colors.textPrimary }]}>{message}</Text>
            </Pressable>
          ))}
        </ScrollView>
        <Text style={[styles.other, { color: colors.textSecondary }]}>{t('reject.other')}</Text>
        <AddField
          value={own}
          onChange={setOwn}
          placeholder={t('reject.custom')}
          action={t('reject.send')}
          onSubmit={() => send(own.trim())}
          maxLength={300}
        />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  sheet: { borderRadius: 28, paddingTop: 8, paddingBottom: 16, marginBottom: 16 },
  header: { flexDirection: 'row', alignItems: 'center', paddingLeft: 20, paddingRight: 8 },
  title: { flex: 1, fontSize: 18, fontWeight: '600' },
  messages: { maxHeight: 260 },
  ready: { minHeight: 52, justifyContent: 'center', paddingHorizontal: 20, paddingVertical: 10 },
  readyText: { fontSize: 16 },
  other: { fontSize: 14, fontWeight: '600', paddingHorizontal: 20, paddingTop: 10, paddingBottom: 8 },
});
