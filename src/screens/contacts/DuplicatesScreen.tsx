import React, { useMemo } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Avatar } from '../../components/Avatar';
import { LIST_TUNING } from '../../components/listTuning';
import { Notice } from '../../components/Notice';
import { useContactChanges } from '../../hooks/UseContactChanges';
import { useI18n } from '../../i18n';
import { formatPhone } from '../../native/CallControl';
import { useContacts } from '../../store/contacts';
import { useTheme } from '../../theme';
import { findDuplicates } from './duplicates';

/** Aynı numara veya aynı tam adla birden çok kez kayıtlı kişiler. Her birleştirme ayrı onaylanır. */
export function DuplicatesScreen() {
  const { colors } = useTheme();
  const { t } = useI18n();
  const { status, contacts, phones } = useContacts();
  const { merge } = useContactChanges();
  const sets = useMemo(() => findDuplicates(contacts, phones), [contacts, phones]);
  const numbersOf = (id: number) =>
    phones
      .filter(p => p.contactId === id)
      .map(p => formatPhone(p.number))
      .join(', ');

  return (
    <FlatList
      {...LIST_TUNING}
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.list}
      data={sets}
      keyExtractor={set => set.key}
      renderItem={({ item }) => (
        <View style={[styles.card, { backgroundColor: colors.surface }]}>
          <View style={styles.top}>
            <Text style={[styles.reason, { color: colors.textSecondary }]}>
              {t(item.reason === 'number' ? 'duplicates.sameNumber' : 'duplicates.sameName')}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${t('contacts.merge')}, ${item.contacts[0].name}`}
              onPress={() => merge(item.contacts, () => undefined)}
              style={({ pressed }) => [styles.merge, { backgroundColor: colors.accentSoft }, pressed && styles.pressed]}
            >
              <Text style={[styles.mergeText, { color: colors.accent }]}>{t('contacts.merge')}</Text>
            </Pressable>
          </View>
          {item.contacts.map(contact => (
            <View key={contact.id} style={styles.row}>
              <Avatar name={contact.name} photo={contact.photo} size={44} />
              <View style={styles.texts}>
                <Text style={[styles.name, { color: colors.textPrimary }]} numberOfLines={1}>
                  {contact.name}
                </Text>
                <Text style={{ color: colors.textSecondary }} numberOfLines={1}>
                  {numbersOf(contact.id) || t('contacts.noNumber')}
                </Text>
              </View>
            </View>
          ))}
        </View>
      )}
      ListEmptyComponent={status === 'loading' ? undefined : <Notice text={t('duplicates.empty')} />}
    />
  );
}

const styles = StyleSheet.create({
  list: { flexGrow: 1, padding: 12 },
  card: { borderRadius: 24, paddingBottom: 8, marginBottom: 12 },
  top: { flexDirection: 'row', alignItems: 'center', paddingLeft: 20, paddingRight: 12, paddingTop: 12 },
  reason: { flex: 1, fontSize: 14, fontWeight: '600' },
  merge: { minHeight: 40, borderRadius: 20, justifyContent: 'center', paddingHorizontal: 18 },
  mergeText: { fontSize: 15, fontWeight: '600' },
  pressed: { opacity: 0.6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 62, paddingHorizontal: 16 },
  texts: { flex: 1, gap: 2 },
  name: { fontSize: 17 },
});
