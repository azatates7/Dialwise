import React, { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TKey, useI18n } from '../i18n';
import { formatPhone } from '../native/CallControl';
import type { PhoneAccount } from '../native/CallControl';
import { useTheme } from '../theme';

type Option = { id: string; label: string };
type Request = { title: TKey; options: Option[]; resolve: (id: string | null) => void };

let showRequest: ((request: Request) => void) | null = null;

/** SIM seçtirir. Vazgeçilirse null döner. */
export function pickSim(accounts: PhoneAccount[]): Promise<string | null> {
  return pick(
    'incall.selectSim',
    accounts.map((a, i) => ({ id: a.id, label: a.label || `SIM ${i + 1}` })),
  );
}

/** Kişinin birden çok numarası varsa seçtirir. Vazgeçilirse null döner. */
export function pickNumber(numbers: readonly string[]): Promise<string | null> {
  return pick(
    'contacts.pickNumber',
    numbers.map(number => ({ id: number, label: formatPhone(number) })),
  );
}

function pick(title: TKey, options: Option[]): Promise<string | null> {
  return new Promise(resolve => (showRequest ? showRequest({ title, options, resolve }) : resolve(null)));
}

/** Uygulamanın kökünde bir kez bulunur; pickSim() veya pickNumber() çağrılınca açılır. */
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
  const close = (id: string | null) => {
    setRequest(null);
    request.resolve(id);
  };

  return (
    <Modal transparent animationType="fade" onRequestClose={() => close(null)}>
      <Pressable
        accessibilityLabel={t('common.cancel')}
        style={[styles.backdrop, { backgroundColor: colors.scrim }]}
        onPress={() => close(null)}
      />
      <View style={[styles.sheet, { backgroundColor: colors.surface, paddingBottom: insets.bottom + 16 }]}>
        <Text style={[styles.title, { color: colors.textSecondary }]}>{t(request.title)}</Text>
        {request.options.map(option => (
          <Pressable
            key={option.id}
            accessibilityRole="button"
            accessibilityLabel={option.label}
            onPress={() => close(option.id)}
            style={({ pressed }) => [styles.item, pressed && { backgroundColor: colors.surfaceVariant }]}>
            <Text style={[styles.label, { color: colors.textPrimary }]}>{option.label}</Text>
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
