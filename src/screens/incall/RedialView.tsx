import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useI18n } from '../../i18n';
import { CallControl, formatPhone, RedialInfo } from '../../native/CallControl';
import { useTheme } from '../../theme';

/** Karşı hat meşgulken geri sayım. Aramayı native taraf başlatır; bu ekrandan çıkmak vazgeçmektir. */
export function RedialView({ redial }: { redial: RedialInfo }) {
  const { colors } = useTheme();
  const { t } = useI18n();
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
  }, []);

  const seconds = Math.max(0, Math.ceil((redial.dueAt - now) / 1000));
  return (
    <>
      <View style={styles.header}>
        <Text style={[styles.name, { color: colors.textPrimary }]} numberOfLines={1} adjustsFontSizeToFit>
          {redial.name || formatPhone(redial.number)}
        </Text>
        {redial.name !== '' && <Text style={{ color: colors.textSecondary }}>{formatPhone(redial.number)}</Text>}
        <Text style={[styles.status, { color: colors.textSecondary }]}>{t('redial.busy')}</Text>
      </View>
      <View style={[styles.card, { backgroundColor: colors.surface }]}>
        <Text style={[styles.countdown, { color: colors.textPrimary }]}>{t('redial.countdown', { seconds })}</Text>
        <Text style={[styles.attempt, { color: colors.textSecondary }]}>
          {t('redial.attempt', { attempt: redial.attempt, attempts: redial.attempts })}
        </Text>
      </View>
      <View style={styles.actions}>
        <Action
          label={t('common.cancel')}
          color={colors.surfaceVariant}
          text={colors.textPrimary}
          onPress={CallControl.cancelRedial}
        />
        <Action
          label={t('redial.now')}
          color={colors.callGreen}
          text={colors.onAccent}
          onPress={CallControl.redialNow}
        />
      </View>
    </>
  );
}

function Action({ label, color, text, onPress }: { label: string; color: string; text: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.action, { backgroundColor: color }, pressed && styles.pressed]}
    >
      <Text style={[styles.actionText, { color: text }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: { flex: 1, alignItems: 'center', paddingTop: 56, gap: 8 },
  name: { fontSize: 34, fontWeight: '600' },
  status: { fontSize: 18 },
  card: { borderRadius: 24, padding: 22, alignItems: 'center', gap: 6 },
  countdown: { fontSize: 18, fontWeight: '600', fontVariant: ['tabular-nums'] },
  attempt: { fontSize: 15 },
  actions: { flexDirection: 'row', gap: 12, paddingTop: 20, paddingBottom: 32 },
  action: { flex: 1, minHeight: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  actionText: { fontSize: 16, fontWeight: '600' },
  pressed: { opacity: 0.6 },
});
