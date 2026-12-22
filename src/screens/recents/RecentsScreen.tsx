import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { SectionList, StyleSheet, Text, View } from 'react-native';
import { NavigationProp, useFocusEffect, useNavigation } from '@react-navigation/native';
import type { RootStackParamList } from '../../app/navigation';
import { CallLogNotice } from '../../components/CallLogNotice';
import { CallRow } from '../../components/CallRow';
import { FilterChip } from '../../components/FilterChip';
import { Header } from '../../components/Header';
import { SearchField } from '../../components/SearchField';
import { Separator } from '../../components/Separator';
import { useCallLog } from '../../hooks/UseCallLog';
import { usePhoneActions } from '../../hooks/UsePhoneActions';
import { useI18n } from '../../i18n';
import { CallLog, CallLogEntry } from '../../native/CallLog';
import { useSettings } from '../../store/settings';
import { useTheme } from '../../theme';
import { groupByDay, searchCalls } from './callLogView';

export function RecentsScreen() {
  const { colors } = useTheme();
  const { t, lang } = useI18n();
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();
  const [missedOnly, setMissedOnly] = useState(false);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const { status, entries, hasMore, loadMore, reload, requestPermission } = useCallLog({ missedOnly });
  const { call, message } = usePhoneActions();
  const { swipeActions } = useSettings();
  // null: arama kapalı.
  const [query, setQuery] = useState<string | null>(null);
  const searching = query !== null && query.trim() !== '';

  // Arama yüklenmiş satırlarda yapılır; geçmişin kalanı arama sırasında sayfa sayfa tamamlanır.
  useEffect(() => {
    if (searching && hasMore) {
      loadMore();
    }
  }, [searching, hasMore, entries.length, loadMore]);

  // Ekran açıkken gelen cevapsızlar da görülmüş sayılır; bu yüzden liste değişince yeniden çalışır.
  useFocusEffect(
    useCallback(() => {
      if (entries.some(e => e.type === 'missed')) {
        CallLog.markMissedAsRead();
      }
    }, [entries]),
  );

  const sections = useMemo(
    () =>
      groupByDay(searchCalls(entries, query ?? ''), new Date(), lang, {
        today: t('common.today'),
        yesterday: t('common.yesterday'),
      }),
    [entries, query, lang, t],
  );

  const toggle = useCallback((id: number) => setExpandedId(prev => (prev === id ? null : id)), []);
  const openDetails = useCallback(
    (entry: CallLogEntry) => navigation.navigate('CallDetail', { number: entry.number, name: entry.name }),
    [navigation],
  );

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <Header title={t('tabs.recents')} onSearch={() => setQuery('')} />
      {query !== null && <SearchField value={query} onChange={setQuery} autoFocus onClose={() => setQuery(null)} />}
      <View style={styles.filters}>
        <FilterChip label={t('recents.all')} selected={!missedOnly} onPress={() => setMissedOnly(false)} />
        <FilterChip label={t('recents.missed')} selected={missedOnly} onPress={() => setMissedOnly(true)} />
      </View>
      <SectionList
        sections={sections}
        keyExtractor={item => String(item.id)}
        extraData={expandedId}
        renderItem={({ item }) => (
          <CallRow
            entry={item}
            expanded={item.id === expandedId}
            swipeEnabled={swipeActions}
            onToggle={toggle}
            onCall={call}
            onMessage={message}
            onDetails={openDetails}
          />
        )}
        renderSectionHeader={({ section }) => (
          <Text style={[styles.section, { color: colors.textSecondary, backgroundColor: colors.background }]}>
            {section.title}
          </Text>
        )}
        ItemSeparatorComponent={Separator}
        ListEmptyComponent={
          <CallLogNotice
            status={status}
            emptyText={t(searching ? 'common.noResults' : missedOnly ? 'recents.emptyMissed' : 'recents.empty')}
            onAllow={requestPermission}
            onRetry={reload}
          />
        }
        keyboardShouldPersistTaps="handled"
        onEndReached={loadMore}
        onEndReachedThreshold={1}
        contentContainerStyle={styles.list}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  filters: { flexDirection: 'row', gap: 8, paddingHorizontal: 20, paddingVertical: 8 },
  list: { flexGrow: 1, paddingBottom: 16 },
  section: { fontSize: 14, fontWeight: '600', paddingHorizontal: 20, paddingTop: 14, paddingBottom: 6 },
});
