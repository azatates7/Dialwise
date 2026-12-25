import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import type { ContactQrProps } from '../../app/navigation';
import { Notice } from '../../components/Notice';
import { useI18n } from '../../i18n';
import { ContactCard, ContactEditor } from '../../native/ContactEditor';
import { useTheme } from '../../theme';
import type { Matrix } from '../../utils/qr';
import { contactQr, runs } from './contactQr';

/** Okuyucuların istediği boş kenar, kare sayısı olarak. */
const QUIET = 4;

export function ContactQrScreen({ route }: ContactQrProps) {
  const { id } = route.params;
  const { colors } = useTheme();
  const { t } = useI18n();
  const { width, height } = useWindowDimensions();
  const [card, setCard] = useState<ContactCard | null | undefined>(undefined);
  useEffect(() => {
    ContactEditor.getCard(id)
      .then(setCard)
      .catch(() => setCard(null));
  }, [id]);
  const matrix = useMemo(() => card && contactQr(card), [card]);

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.content}>
      {card && matrix && (
        <>
          <Text style={[styles.name, { color: colors.textPrimary }]}>{card.name}</Text>
          <Code
            matrix={matrix}
            size={Math.min(width - 48, height * 0.6, 420)}
            label={`${t('contacts.qr')}, ${card.name}`}
          />
          <Text style={[styles.detail, { color: colors.textSecondary }]}>{t('contacts.qrDetail')}</Text>
        </>
      )}
      {(card === null || (card && !matrix)) && <Notice text={t(card ? 'contacts.openFailed' : 'contacts.notFound')} />}
    </ScrollView>
  );
}

/** Koyu temada da beyaz üstüne siyah: okuyucular ters renkleri her zaman tanımaz. */
function Code({ matrix, size, label }: { matrix: Matrix; size: number; label: string }) {
  // Kare boyu tam piksel olmayınca satırlar arasında ince çizgi görünür; aşağı yuvarlanır.
  const cell = Math.max(2, Math.floor(size / (matrix.length + QUIET * 2)));
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={label}
      style={[styles.code, { padding: cell * QUIET }]}
    >
      {matrix.map((row, y) => (
        <View key={y} style={{ width: cell * matrix.length, height: cell }}>
          {runs(row).map(([x, length]) => (
            <View key={x} style={[styles.dark, { left: x * cell, width: length * cell, height: cell }]} />
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: 20, padding: 24 },
  name: { fontSize: 24, fontWeight: '600', textAlign: 'center' },
  code: { backgroundColor: '#FFFFFF', borderRadius: 24 },
  dark: { position: 'absolute', backgroundColor: '#000000' },
  detail: { fontSize: 15, lineHeight: 21, textAlign: 'center' },
});
