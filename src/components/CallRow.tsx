import React, { memo, useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { formatTime, useI18n } from '../i18n';
import type { CallLogEntry } from '../native/CallLog';
import { typeInfo } from '../screens/recents/callLogView';
import { formatPhone } from '../native/CallControl';
import { useTheme } from '../theme';
import { ActionButton } from './ActionButton';
import { AudioPlayer } from './AudioPlayer';
import { Icon } from './Icon';
import { SwipeableRow } from './SwipeableRow';

type Props = {
  entry: CallLogEntry;
  expanded: boolean;
  /** Çoklu seçim sürüyorsa seçili olup olmadığı, sürmüyorsa null. */
  selected?: boolean | null;
  swipeEnabled: boolean;
  onToggle: (id: number) => void;
  /** Basılı tutunca ve seçim sürerken dokununca. */
  onSelect?: (id: number) => void;
  onCall: (number: string) => void;
  onMessage: (number: string) => void;
  onDetails: (entry: CallLogEntry) => void;
};

/** Son aramalar satırı. Dokununca Ara / Mesaj / Detay ve kayıt varsa Kaydı dinle açılır. */
export const CallRow = memo(function CallRowView(props: Props) {
  const { entry, expanded, selected = null, swipeEnabled, onToggle, onSelect, onCall, onMessage, onDetails } = props;
  const { colors } = useTheme();
  const { t, lang } = useI18n();
  const { icon, label } = typeInfo(entry.type);
  const missed = entry.type === 'missed';
  const title = entry.name || formatPhone(entry.number) || t('call.private');
  const time = formatTime(new Date(entry.date), lang);

  // Satır kapanınca oynatıcı da kapanır; yeniden açılınca kendiliğinden çalmaz.
  const [listening, setListening] = useState(false);
  useEffect(() => {
    if (!expanded) {
      setListening(false);
    }
  }, [expanded]);

  const call = useCallback(() => onCall(entry.number), [onCall, entry.number]);
  const message = useCallback(() => onMessage(entry.number), [onMessage, entry.number]);

  const row = (
    <View style={{ backgroundColor: colors.surface }}>
      <Pressable
        accessibilityRole={selected === null ? 'button' : 'checkbox'}
        accessibilityLabel={[title, t(label), time, ...(entry.recordingId > 0 ? [t('call.recorded')] : [])].join(', ')}
        accessibilityState={selected === null ? { expanded } : { checked: selected }}
        onPress={() => {
          if (selected !== null) {
            onSelect?.(entry.id);
          } else if (entry.number || entry.recordingId > 0) {
            // Gizli numarada kaydı dinlemek dışında yapılacak işlem yok.
            onToggle(entry.id);
          }
        }}
        onLongPress={onSelect && (() => onSelect(entry.id))}
        style={({ pressed }) => [styles.row, (pressed || selected) && { backgroundColor: colors.surfaceVariant }]}
      >
        <Icon
          name={selected ? 'ic_check' : icon}
          color={selected ? colors.accent : missed ? colors.missed : colors.textSecondary}
          size={20}
        />
        <View style={styles.texts}>
          <Text style={[styles.title, { color: missed ? colors.missed : colors.textPrimary }]} numberOfLines={1}>
            {title}
          </Text>
          {expanded && entry.name !== '' && (
            <Text style={[styles.number, { color: colors.textSecondary }]}>{formatPhone(entry.number)}</Text>
          )}
        </View>
        {entry.recordingId > 0 && <Icon name="ic_mic" color={colors.textSecondary} size={18} />}
        {entry.simSlot > 0 && (
          <View style={[styles.sim, { borderColor: colors.textSecondary }]}>
            <Text style={[styles.simText, { color: colors.textSecondary }]}>{entry.simSlot}</Text>
          </View>
        )}
        <Text style={[styles.time, { color: colors.textSecondary }]}>{time}</Text>
      </Pressable>
      {expanded && (
        <View style={styles.actions}>
          {entry.number !== '' && (
            <>
              <ActionButton icon="ic_call" label={t('call.call')} color={colors.callGreen} onPress={call} />
              <ActionButton icon="ic_message" label={t('call.message')} color={colors.accent} onPress={message} />
              <ActionButton
                icon="ic_info"
                label={t('call.details')}
                color={colors.textSecondary}
                onPress={() => onDetails(entry)}
              />
            </>
          )}
          {entry.recordingId > 0 && (
            <ActionButton
              icon="ic_play"
              label={t('call.listen')}
              color={colors.accent}
              onPress={() => setListening(true)}
            />
          )}
        </View>
      )}
      {expanded && listening && entry.recordingId > 0 && <AudioPlayer id={entry.recordingId} autoPlay />}
    </View>
  );

  return entry.number && swipeEnabled ? (
    <SwipeableRow onSwipeRight={call} onSwipeLeft={message}>
      {row}
    </SwipeableRow>
  ) : (
    row
  );
});

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 20, minHeight: 64 },
  texts: { flex: 1, paddingVertical: 10 },
  title: { fontSize: 17 },
  number: { fontSize: 14, marginTop: 2 },
  sim: { width: 18, height: 18, borderWidth: 1, borderRadius: 4, alignItems: 'center', justifyContent: 'center' },
  simText: { fontSize: 11, lineHeight: 14 },
  time: { fontSize: 14 },
  actions: { flexDirection: 'row', paddingHorizontal: 20, paddingBottom: 8 },
});
