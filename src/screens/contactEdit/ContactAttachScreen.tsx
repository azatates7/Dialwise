import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { ContactAttachProps } from '../../app/navigation';
import { CardItem } from '../../components/CardItem';
import { ContactPicker } from '../../components/ContactPicker';
import { Icon } from '../../components/Icon';
import { useI18n } from '../../i18n';
import { useTheme } from '../../theme';

/** Numara yeni bir kişiye mi, listeden seçilene mi eklenecek? İkisinde de form dolu açılır. */
export function ContactAttachScreen({ navigation, route }: ContactAttachProps) {
  const { colors } = useTheme();
  const { t } = useI18n();
  const prefill = route.params;
  return (
    <ContactPicker
      onPick={({ id }) => navigation.replace('ContactEdit', { id, prefill })}
      header={
        <CardItem first last style={styles.card}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('contacts.createNew')}
            onPress={() => navigation.replace('ContactEdit', { prefill })}
            style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surfaceVariant }]}
          >
            <View style={[styles.icon, { backgroundColor: colors.accentSoft }]}>
              <Icon name="ic_person_add" color={colors.accent} size={24} />
            </View>
            <Text style={[styles.text, { color: colors.accent }]}>{t('contacts.createNew')}</Text>
          </Pressable>
        </CardItem>
      }
    />
  );
}

const styles = StyleSheet.create({
  card: { marginBottom: 12 },
  row: { minHeight: 66, flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16 },
  icon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  text: { fontSize: 17, fontWeight: '600' },
});
