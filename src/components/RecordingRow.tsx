import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { dayHeader, formatBytes, formatDuration, formatTime, useI18n } from '../i18n';
import { formatPhone } from '../native/CallControl';
import type { Recording } from '../native/Recordings';
import { useTheme } from '../theme';
import { ActionButton } from './ActionButton';
import { AudioPlayer } from './AudioPlayer';
import { Icon } from './Icon';

type Props = {
  recording: Recording;
  expanded: boolean;
  /** Çoklu seçim sürüyorsa seçili olup olmadığı, sürmüyorsa null. */
  selected?: boolean | null;
  /** Listede gün başlığı yoksa satırda gün de yazılır. */
  showDay?: boolean;
  onPress: (id: number) => void;
  onLongPress?: (id: number) => void;
  onShare: (ids: readonly number[]) => void;
  onDelete: (ids: readonly number[]) => void;
};

/** Kayıt satırı. Dokununca oynatıcı açılır. */
export const RecordingRow = memo(function RecordingRowView(props: Props) {
  const { recording, expanded, selected = null, showDay, onPress, onLongPress, onShare, onDelete } = props;
  const { colors } = useTheme();
  const { t, lang } = useI18n();
  const outgoing = recording.direction === 'out';
  const title = recording.name || formatPhone(recording.number) || t('call.private');
  const date = new Date(recording.date);
  const day = dayHeader(date, new Date(), lang, { today: t('common.today'), yesterday: t('common.yesterday') });
  const details = [
    ...(showDay ? [day] : []),
    formatTime(date, lang),
    formatDuration(recording.durationMs / 1000, lang),
    formatBytes(recording.sizeBytes, lang),
  ].join(' · ');
  const silence =
    recording.silence === 'blocked' ? t('records.blocked') : recording.silence === 'empty' ? t('records.silent') : null;

  return (
    <View style={{ backgroundColor: colors.surface }}>
      <Pressable
        accessibilityRole={selected === null ? 'button' : 'checkbox'}
        accessibilityLabel={`${title}, ${t(outgoing ? 'call.type.outgoing' : 'call.type.incoming')}, ${details}${
          silence ? `, ${silence}` : ''
        }`}
        accessibilityState={selected === null ? { expanded } : { checked: selected }}
        onPress={() => onPress(recording.id)}
        onLongPress={onLongPress && (() => onLongPress(recording.id))}
        style={({ pressed }) => [styles.row, (pressed || selected) && { backgroundColor: colors.surfaceVariant }]}
      >
        <Icon
          name={selected ? 'ic_check' : outgoing ? 'ic_call_made' : 'ic_call_received'}
          color={selected ? colors.accent : colors.textSecondary}
          size={20}
        />
        <View style={styles.texts}>
          <Text style={[styles.title, { color: colors.textPrimary }]} numberOfLines={1}>
            {title}
          </Text>
          <Text style={{ color: colors.textSecondary }}>{details}</Text>
          {silence && <Text style={{ color: colors.callRed }}>{silence}</Text>}
        </View>
      </Pressable>
      {expanded && (
        <View style={styles.panel}>
          <AudioPlayer id={recording.id} durationMs={recording.durationMs} />
          <View style={styles.actions}>
            <ActionButton
              icon="ic_share"
              label={t('records.share')}
              color={colors.accent}
              onPress={() => onShare([recording.id])}
            />
            <ActionButton
              icon="ic_delete"
              label={t('records.delete')}
              color={colors.callRed}
              onPress={() => onDelete([recording.id])}
            />
          </View>
        </View>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 20, minHeight: 68 },
  texts: { flex: 1, gap: 2, paddingVertical: 10 },
  title: { fontSize: 17 },
  panel: { paddingBottom: 8 },
  actions: { flexDirection: 'row', paddingHorizontal: 20 },
});
