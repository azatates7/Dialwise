import React, { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useI18n } from '../i18n';
import type { PhoneAccount } from '../native/CallControl';
import { useTheme } from '../theme';

type Request = { accounts: PhoneAccount[]; resolve: (accountId: string | null) => void };

let showRequest: ((request: Request) => void) | null = null;

/** SIM seçtirir. Vazgeçilirse null döner. */
export function pickSim(accounts: PhoneAccount[]): Promise<string | null> {
  return new Promise(resolve => (showRequest ? showRequest({ accounts, resolve }) : resolve(null)));
}

/** Uygulamanın kökünde bir kez bulunur; pickSim() çağrılınca açılır. */
export function SimPickerHost() {
  const { colors } = useTheme();
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const [request, setRequest] = useState<Request | null>(null);

  useEffect(() => {
    showRequest = next =>
      setRequest(previous => {
        previous?.resolve(null);
        return next;
      });
    return () => {
      showRequest = null;
    };
  }, []);

  if (!request) {
    return null;
  }
  const close = (accountId: string | null) => {
    setRequest(null);
    request.resolve(accountId);
  };

  return (
    <Modal transparent animationType="fade" onRequestClose={() => close(null)}>
      <Pressable
        accessibilityLabel={t('common.cancel')}
        style={[styles.backdrop, { backgroundColor: colors.scrim }]}
        onPress={() => close(null)}
      />
      <View style={[styles.sheet, { backgroundColor: colors.surface, paddingBottom: insets.bottom + 16 }]}>
        <Text style={[styles.title, { color: colors.textSecondary }]}>{t('incall.selectSim')}</Text>
        {request.accounts.map((account, i) => (
          <Pressable
            key={account.id}
            accessibilityRole="button"
            accessibilityLabel={account.label}
            onPress={() => close(account.id)}
            style={({ pressed }) => [styles.item, pressed && { backgroundColor: colors.surfaceVariant }]}>
            <Text style={[styles.label, { color: colors.textPrimary }]}>{account.label || `SIM ${i + 1}`}</Text>
          </Pressable>
        ))}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1 },
  sheet: { borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingTop: 20 },
  title: { fontSize: 14, paddingHorizontal: 24, paddingBottom: 8 },
  item: { paddingHorizontal: 24, paddingVertical: 18 },
  label: { fontSize: 18 },
});
