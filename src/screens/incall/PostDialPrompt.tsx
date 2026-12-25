import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useI18n } from '../../i18n';
import { CallControl, CallInfo } from '../../native/CallControl';
import { useTheme } from '../../theme';

/** Numaranın devamındaki dahili numara; karşı taraf açıp menü okununca kullanıcı gönderir. */
export function PostDialPrompt({ call }: { call: CallInfo }) {
  const { colors } = useTheme();
  const { t } = useI18n();
  return (
    <View style={[styles.card, { backgroundColor: colors.surface }]}>
      <Text style={[styles.title, { color: colors.textPrimary }]}>
        {t('incall.postDial', { digits: call.postDial })}
      </Text>
      <View style={styles.buttons}>
        <Pressable
          accessibilityRole="button"
          onPress={() => CallControl.continuePostDial(call.id, false)}
          style={styles.button}
        >
          <Text style={[styles.label, { color: colors.textSecondary }]}>{t('common.cancel')}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => CallControl.continuePostDial(call.id, true)}
          style={styles.button}
        >
          <Text style={[styles.label, { color: colors.accent }]}>{t('incall.postDialSend')}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { alignSelf: 'stretch', borderRadius: 24, marginTop: 12, paddingHorizontal: 20, paddingTop: 14 },
  title: { fontSize: 17 },
  buttons: { flexDirection: 'row', justifyContent: 'flex-end' },
  button: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 14 },
  label: { fontSize: 16, fontWeight: '600' },
});
