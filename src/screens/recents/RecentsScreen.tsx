import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, ScrollView, SectionList, StyleSheet, Text, View } from 'react-native';
import { NavigationProp, useFocusEffect, useNavigation, useScrollToTop } from '@react-navigation/native';
import type { RootStackParamList } from '../../app/navigation';
import { CallLogNotice } from '../../components/CallLogNotice';
import { CallRow } from '../../components/CallRow';
import { FilterChip } from '../../components/FilterChip';
import { Header } from '../../components/Header';
import { IconButton } from '../../components/IconButton';
import { LIST_TUNING } from '../../components/listTuning';
import { SearchField } from '../../components/SearchField';
import { SectionTitle } from '../../components/SectionTitle';
import { useCallbackReminder } from '../../hooks/UseCallbackReminder';
import { useCallDeletion } from '../../hooks/UseCallDeletion';
import { CallFilter, useCallLog } from '../../hooks/UseCallLog';
import { usePhoneActions } from '../../hooks/UsePhoneActions';
import { usePhotos } from '../../hooks/UsePhotos';
import { TKey, useI18n } from '../../i18n';
import { CallLog, CallLogEntry } from '../../native/CallLog';
import { useSettings } from '../../store/settings';
import { useTheme } from '../../theme';
import { CallGroup, groupByDay, groupCalls, searchCalls, tail } from './callLogView';

const FILTERS: [CallFilter | undefined, TKey][] = [
  [undefined, 'recents.all'],
  ['missed', 'recents.missed'],
  ['incoming', 'call.type.incoming'],
  ['outgoing', 'call.type.outgoing'],
];
const NONE: ReadonlySet<number> = new Set();

export function RecentsScreen() {
  const { colors } = useTheme();
  const { t, lang } = useI18n();
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();
  const [filter, setFilter] = useState<CallFilter | undefined>(undefined);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const { status, entries, hasMore, loadMore, reload, requestPermission } = useCallLog({ type: filter });
  const { call, message } = usePhoneActions();
  const { swipeActions } = useSettings();
  // null: arama kapalı.
  const [query, setQuery] = useState<string | null>(null);
  const searching = query !== null && query.trim() !== '';
  const deleteCalls = useCallDeletion();
  const remind = useCallbackReminder();
  const [selected, setSelected] = useState(NONE);
  /** Tümü seçiliyse seçime sonradan yüklenen satırlar da girer. */
  const [allSelected, setAllSelected] = useState(false);

  // Arama ve tümünü seçme yüklenmiş satırlarda çalışır; geçmişin kalanı o sırada sayfa sayfa tamamlanır.
  useEffect(() => {
    if ((searching || allSelected) && hasMore) {
      loadMore();
    }
  }, [searching, allSelected, hasMore, entries.length, loadMore]);

  // Ekran açıkken gelen cevapsızlar da görülmüş sayılır; bu yüzden liste değişince yeniden çalışır.
  useFocusEffect(
    useCallback(() => {
      if (entries.some(e => e.type === 'missed')) {
        CallLog.markMissedAsRead();
      }
    }, [entries]),
  );

  const visible = useMemo(() => searchCalls(entries, query ?? ''), [entries, query]);
  const sections = useMemo(
    () =>
      groupByDay(visible, new Date(), lang, { today: t('common.today'), yesterday: t('common.yesterday') }).map(
        day => ({
          title: day.title,
          data: groupCalls(day.data),
        }),
      ),
    [visible, lang, t],
  );

  const photos = usePhotos();
  const list = useRef<SectionList<CallGroup>>(null);
  // Açık sekmeye yeniden dokununca liste başa döner.
  useScrollToTop(list);

  // Filtreyle gizlenen aramalar seçili kalıp yanlışlıkla silinmesin.
  const selectedIds = useMemo(
    () => visible.filter(e => allSelected || selected.has(e.id)).map(e => e.id),
    [visible, selected, allSelected],
  );
  const selecting = selectedIds.length > 0;
  const clearSelection = useCallback(() => {
    setSelected(NONE);
    setAllSelected(false);
  }, []);
  // "Tümü" yalnızca o anki sonuçlar içindir: arama değişince başka aramaları kapsamasın.
  const search = (text: string | null) => {
    clearSelection();
    setQuery(text);
  };
  const toggleSelected = useCallback(
    ({ calls }: CallGroup) => {
      const next = new Set(selectedIds);
      const chosen = calls.every(c => next.has(c.id));
      calls.forEach(c => (chosen ? next.delete(c.id) : next.add(c.id)));
      setExpandedId(null);
      setAllSelected(false);
      setSelected(next);
    },
    [selectedIds],
  );

  // Seçim sürerken geri tuşu uygulamadan çıkmak yerine seçimi bırakır.
  useFocusEffect(
    useCallback(() => {
      if (!selecting) {
        return undefined;
      }
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        clearSelection();
        return true;
      });
      return () => sub.remove();
    }, [selecting, clearSelection]),
  );

  const toggle = useCallback((id: number) => setExpandedId(prev => (prev === id ? null : id)), []);
  const openDetails = useCallback(
    (entry: CallLogEntry) => navigation.navigate('CallDetail', { number: entry.number, name: entry.name }),
    [navigation],
  );

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <Header
        title={t('tabs.recents')}
        action={{ icon: 'ic_search', label: t('common.search'), onPress: () => search('') }}
      />
      {query !== null && <SearchField value={query} onChange={search} autoFocus onClose={() => search(null)} />}
      <View style={styles.bar}>
        {selecting ? (
          <>
            <IconButton
              icon="ic_close"
              label={t('records.clearSelection')}
              color={colors.textPrimary}
              onPress={clearSelection}
            />
            <Text style={[styles.count, { color: colors.textPrimary }]}>
              {t('records.selected', { count: selectedIds.length })}
            </Text>
            <FilterChip label={t('recents.selectAll')} selected={allSelected} onPress={() => setAllSelected(true)} />
            {/* Tümü seçilirken geçmişin kalanı hâlâ yükleniyorsa silme beklenir. */}
            {!(allSelected && hasMore) && (
              <IconButton
                icon="ic_delete"
                label={t('records.delete')}
                color={colors.callRed}
                onPress={() => deleteCalls(selectedIds, clearSelection)}
              />
            )}
          </>
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
            {FILTERS.map(([type, label]) => (
              <FilterChip key={label} label={t(label)} selected={filter === type} onPress={() => setFilter(type)} />
            ))}
          </ScrollView>
        )}
      </View>
      <SectionList
        {...LIST_TUNING}
        ref={list}
        sections={sections}
        keyExtractor={item => String(item.id)}
        extraData={[expandedId, selectedIds]}
        renderItem={({ item, index, section }) => (
          <CallRow
            group={item}
            first={index === 0}
            last={index === section.data.length - 1}
            photo={photos.get(tail(item.calls[0].number))}
            expanded={!selecting && item.id === expandedId}
            selected={selecting ? allSelected || item.calls.every(c => selected.has(c.id)) : null}
            swipeEnabled={swipeActions && !selecting}
            onToggle={toggle}
            onSelect={toggleSelected}
            onCall={call}
            onMessage={message}
            onRemind={remind}
            onDetails={openDetails}
          />
        )}
        renderSectionHeader={({ section }) => <SectionTitle title={section.title} />}
        stickySectionHeadersEnabled={false}
        ListEmptyComponent={
          <CallLogNotice
            status={status}
            emptyText={t(
              searching ? 'common.noResults' : filter === 'missed' ? 'recents.emptyMissed' : 'recents.empty',
            )}
            onAllow={requestPermission}
            onRetry={reload}
          />
        }
        keyboardShouldPersistTaps="handled"
        onEndReached={loadMore}
        onEndReachedThreshold={2}
        contentContainerStyle={styles.list}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  bar: { flexDirection: 'row', alignItems: 'center', height: 56, paddingHorizontal: 8 },
  filters: { alignItems: 'center', gap: 8, paddingHorizontal: 12 },
  count: { flex: 1, fontSize: 17, fontWeight: '600' },
  list: { flexGrow: 1, paddingBottom: 16 },
});
