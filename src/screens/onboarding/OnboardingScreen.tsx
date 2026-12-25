import React, { useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useI18n } from '../../i18n';
import { useTheme } from '../../theme';

type Props = {
  onRequest: () => Promise<boolean>;
  onSkip: () => void;
};

const STEPS = ['onboarding.step1', 'onboarding.step2', 'onboarding.step3'] as const;

export function OnboardingScreen({ onRequest, onSkip }: Props) {
  const { colors } = useTheme();
  const { t } = useI18n();
  const [denied, setDenied] = useState(false);
  const [busy, setBusy] = useState(false);
  const appName = t('app.name');

  const handleRequest = async () => {
    setBusy(true);
    try {
      const granted = await onRequest();
      setDenied(!granted);
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>{t('onboarding.title')}</Text>
        {/* Engellendiyse açıklama yerine adımlar: düğme küçük ekranda da görünsün. */}
        {!denied && (
          <>
            <Text style={[styles.body, { color: colors.textSecondary }]}>{t('onboarding.body', { appName })}</Text>
            <Text style={[styles.body, { color: colors.textSecondary }]}>{t('onboarding.data', { appName })}</Text>
          </>
        )}
        {denied && (
          <>
            <Text style={[styles.body, { color: colors.callRed }]}>{t('onboarding.denied', { appName })}</Text>
            {/* Android, mağaza dışından yüklenen uygulamaya bu rolü kullanıcı izin verene kadar kapatır. */}
            <View style={[styles.card, { backgroundColor: colors.surface }]}>
              <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>{t('onboarding.restricted')}</Text>
              {STEPS.map((step, i) => (
                <Text key={step} style={[styles.body, { color: colors.textPrimary }]}>
                  {i + 1}. {t(step)}
                </Text>
              ))}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('onboarding.appInfo')}
                onPress={() => Linking.openSettings().catch(() => undefined)}
                style={({ pressed }) => [
                  styles.appInfo,
                  { backgroundColor: colors.surfaceVariant },
                  pressed && styles.pressed,
                ]}
              >
                <Text style={[styles.primaryText, { color: colors.textPrimary }]}>{t('onboarding.appInfo')}</Text>
              </Pressable>
            </View>
          </>
        )}
      </ScrollView>

      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          disabled={busy}
          onPress={handleRequest}
          style={({ pressed }) => [
            styles.primary,
            { backgroundColor: colors.accent, opacity: pressed || busy ? 0.7 : 1 },
          ]}
        >
          <Text style={[styles.primaryText, { color: colors.onAccent }]}>{t('onboarding.action')}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={onSkip} style={styles.secondary}>
          <Text style={[styles.secondaryText, { color: colors.accent }]}>{t('onboarding.later')}</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 24 },
  content: { flexGrow: 1, justifyContent: 'center', gap: 16, paddingVertical: 24 },
  title: { fontSize: 28, fontWeight: '600' },
  body: { fontSize: 16, lineHeight: 22 },
  card: { borderRadius: 24, padding: 20, gap: 10 },
  cardTitle: { fontSize: 16, fontWeight: '600' },
  appInfo: { borderRadius: 24, paddingVertical: 14, alignItems: 'center', marginTop: 6 },
  pressed: { opacity: 0.6 },
  actions: { paddingBottom: 24, gap: 8 },
  primary: { borderRadius: 28, paddingVertical: 16, alignItems: 'center' },
  primaryText: { fontSize: 16, fontWeight: '600' },
  secondary: { paddingVertical: 14, alignItems: 'center' },
  secondaryText: { fontSize: 16 },
});
