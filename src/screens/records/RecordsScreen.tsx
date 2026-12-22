import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { BackHandler, SectionList, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { RecordsProps } from '../../app/navigation';
import { FilterChip } from '../../components/FilterChip';
import { IconButton } from '../../components/IconButton';
import { Notice } from '../../components/Notice';
import { RecordingRow } from '../../components/RecordingRow';
import { SearchField } from '../../components/SearchField';
import { Separator } from '../../components/Separator';
import { useRecordingActions } from '../../hooks/UseRecordingActions';
import { useRecordings } from '../../hooks/UseRecordings';
import { useI18n } from '../../i18n';
import { useTheme } from '../../theme';
import { groupByDay, searchCalls } from '../recents/callLogView';

const NONE: ReadonlySet<number> = new Set();

/** Ses kayıtları. route.params.numbers verilirse yalnızca o kişinin kayıtları. */
export function RecordsScreen({ route }: RecordsProps) {
  const { colors } = useTheme();
  const { t, lang } = useI18n();
  const [direction, setDirection] = useState<'in' | 'out' | undefined>(undefined);
  const { status, recordings, hasMore, loadMore, reload } = useRecordings({
    direction,
    numbers: route.params?.numbers,
  });
  const { share, remove } = useRecordingActions();
  const [query, setQuery] = useState('');
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [selected, setSelected] = useState(NONE);
  const searching = query.trim() !== '';

  // Arama yüklenmiş satırlarda yapılır; kalan kayıtlar arama sırasında sayfa sayfa tamamlanır.
  useEffect(() => {
    if (searching && hasMore) {
      loadMore();
    }
  }, [searching, hasMore, loadMore, recordings.length]);

  const visible = useMemo(() => searchCalls(recordings, query), [recordings, query]);
  const sections = useMemo(
    () => groupByDay(visible, new Date(), lang, { today: t('common.today'), yesterday: t('common.yesterday') }),
    [visible, lang, t],
  );
  // Filtreyle gizlenen veya silinen kayıtlar seçili kalıp yanlışlıkla silinmesin.
  const selectedIds = useMemo(() => visible.filter(r => selected.has(r.id)).map(r => r.id), [visible, selected]);
  const selecting = selectedIds.length > 0;

  const toggleSelected = useCallback((id: number) => {
    setExpandedId(null);
    setSelected(prev => {
      const next = new Set(prev);
      if (!next.delete(id)) {
        next.add(id);
      }
      return next;
    });
  }, []);
  const toggleExpanded = useCallback((id: number) => setExpandedId(prev => (prev === id ? null : id)), []);
  const clearSelection = useCallback(() => setSelected(NONE), []);

  // Seçim sürerken geri tuşu ekrandan çıkmak yerine seçimi bırakır.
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

  const empty = {
    loading: undefined,
    error: <Notice text={t('records.error')} action={t('common.retry')} onAction={reload} />,
    ready: <Notice text={t(searching || direction ? 'common.noResults' : 'records.empty')} />,
  }[status];

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <SearchField value={query} onChange={setQuery} />
      {selecting ? (
        <View style={styles.bar}>
          <IconButton
            icon="ic_close"
            label={t('records.clearSelection')}
            color={colors.textPrimary}
            onPress={clearSelection}
          />
          <Text style={[styles.count, { color: colors.textPrimary }]}>
            {t('records.selected', { count: selectedIds.length })}
          </Text>
          <IconButton
            icon="ic_share"
            label={t('records.share')}
            color={colors.accent}
            onPress={() => share(selectedIds)}
          />
          <IconButton
            icon="ic_delete"
            label={t('records.delete')}
            color={colors.callRed}
            onPress={() => remove(selectedIds, clearSelection)}
          />
        </View>
      ) : (
        <View style={[styles.bar, styles.filters]}>
          <FilterChip label={t('recents.all')} selected={!direction} onPress={() => setDirection(undefined)} />
          <FilterChip
            label={t('call.type.incoming')}
            selected={direction === 'in'}
            onPress={() => setDirection('in')}
          />
          <FilterChip
            label={t('call.type.outgoing')}
            selected={direction === 'out'}
            onPress={() => setDirection('out')}
          />
        </View>
      )}
      <SectionList
        sections={sections}
        keyExtractor={item => String(item.id)}
        renderItem={({ item }) => (
          <RecordingRow
            recording={item}
            expanded={!selecting && item.id === expandedId}
            selected={selecting ? selected.has(item.id) : null}
            onPress={selecting ? toggleSelected : toggleExpanded}
            onLongPress={toggleSelected}
            onShare={share}
            onDelete={remove}
          />
        )}
        renderSectionHeader={({ section }) => (
          <Text style={[styles.section, { color: colors.textSecondary, backgroundColor: colors.background }]}>
            {section.title}
          </Text>
        )}
        ItemSeparatorComponent={Separator}
        ListEmptyComponent={empty}
        keyboardShouldPersistTaps="handled"
        onEndReached={loadMore}
        onEndReachedThreshold={1}
        contentContainerStyle={styles.list}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingTop: 4 },
  bar: { flexDirection: 'row', alignItems: 'center', height: 56, paddingHorizontal: 8 },
  filters: { gap: 8, paddingHorizontal: 20 },
  count: { flex: 1, fontSize: 17, fontWeight: '600' },
  list: { flexGrow: 1, paddingBottom: 24 },
  section: { fontSize: 14, fontWeight: '600', paddingHorizontal: 20, paddingTop: 14, paddingBottom: 6 },
});
