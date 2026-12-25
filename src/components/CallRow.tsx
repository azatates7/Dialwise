import React, { memo, useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { formatDuration, formatTime, useI18n } from '../i18n';
import { formatPhone } from '../native/CallControl';
import type { CallLogEntry } from '../native/CallLog';
import { CallGroup, isUnanswered, typeInfo } from '../screens/recents/callLogView';
import { useTheme } from '../theme';
import { ActionButton } from './ActionButton';
import { AudioPlayer } from './AudioPlayer';
import { Avatar } from './Avatar';
import { CardItem } from './CardItem';
import { Icon } from './Icon';
import { IconButton } from './IconButton';
import { SwipeableRow } from './SwipeableRow';

type Props = {
  group: CallGroup;
  first: boolean;
  last: boolean;
  photo?: string;
  expanded: boolean;
  /** Çoklu seçim sürüyorsa seçili olup olmadığı, sürmüyorsa null. */
  selected?: boolean | null;
  swipeEnabled: boolean;
  onToggle: (id: number) => void;
  /** Basılı tutunca ve seçim sürerken dokununca; satırdaki tüm aramalar birlikte seçilir. */
  onSelect: (group: CallGroup) => void;
  onCall: (number: string) => void;
  onMessage: (number: string) => void;
  /** Yalnızca cevapsız kalan aramalarda sunulur. */
  onRemind: (number: string) => void;
  onDetails: (entry: CallLogEntry) => void;
};

/** Son aramalar satırı: bir kişiyle art arda yapılan aramalar. Dokununca işlemler ve kayıt varsa Kaydı dinle açılır. */
export const CallRow = memo(function CallRowView(props: Props) {
  const { group, first, last, photo, expanded, selected = null, swipeEnabled } = props;
  const { onToggle, onSelect, onCall, onMessage, onRemind, onDetails } = props;
  const { colors } = useTheme();
  const { t, lang } = useI18n();
  // Satır en yeni aramayı gösterir.
  const { calls } = group;
  const [entry] = calls;
  const several = calls.length > 1;
  const recorded = calls.some(c => c.recordingId > 0);
  const missed = entry.type === 'missed';
  const title = entry.name || formatPhone(entry.number) || t('call.private');
  const describe = (c: CallLogEntry) =>
    [
      t(typeInfo(c.type).label),
      formatTime(new Date(c.date), lang),
      ...(c.duration > 0 ? [formatDuration(c.duration, lang)] : []),
    ].join(' · ');
  const detail = describe(entry);

  // Dinlenen kayıt. Satır kapanınca oynatıcı da kapanır; yeniden açılınca kendiliğinden çalmaz.
  const [listening, setListening] = useState(0);
  useEffect(() => {
    if (!expanded) {
      setListening(0);
    }
  }, [expanded]);

  const call = useCallback(() => onCall(entry.number), [onCall, entry.number]);
  const message = useCallback(() => onMessage(entry.number), [onMessage, entry.number]);

  const row = (
    <View style={{ backgroundColor: selected ? colors.surfaceVariant : colors.surface }}>
      <View style={styles.row}>
        <Pressable
          accessibilityRole={selected === null ? 'button' : 'checkbox'}
          accessibilityLabel={[
            several ? `${title} (${calls.length})` : title,
            detail,
            ...(recorded ? [t('call.recorded')] : []),
          ].join(', ')}
          accessibilityState={selected === null ? { expanded } : { checked: selected }}
          onPress={() => {
            if (selected !== null) {
              onSelect(group);
            } else if (entry.number || recorded) {
              // Gizli numarada kaydı dinlemek dışında yapılacak işlem yok.
              onToggle(group.id);
            }
          }}
          onLongPress={() => onSelect(group)}
          style={({ pressed }) => [styles.person, pressed && styles.pressed]}
        >
          {selected ? (
            <View style={[styles.check, { backgroundColor: colors.accent }]}>
              <Icon name="ic_check" color={colors.onAccent} size={24} />
            </View>
          ) : (
            <Avatar name={entry.name} photo={photo} size={44} />
          )}
          <View style={styles.texts}>
            <Text style={[styles.title, { color: missed ? colors.missed : colors.textPrimary }]} numberOfLines={1}>
              {title}
              {several && <Text style={[styles.count, { color: colors.textSecondary }]}>{` (${calls.length})`}</Text>}
            </Text>
            <Text style={{ color: colors.textSecondary }} numberOfLines={2}>
              {recorded ? `${detail} · ${t('recents.hasRecording')}` : detail}
            </Text>
          </View>
          <SimBadge slot={entry.simSlot} />
        </Pressable>
        {entry.number !== '' && selected === null && (
          <IconButton icon="ic_call" label={`${t('call.call')}, ${title}`} color={colors.callGreen} onPress={call} />
        )}
      </View>
      {expanded && (
        <>
          {entry.name !== '' && (
            <Text style={[styles.number, { color: colors.textSecondary }]}>{formatPhone(entry.number)}</Text>
          )}
          {several &&
            calls.map(c => (
              <View key={c.id} style={styles.call}>
                <Icon
                  name={typeInfo(c.type).icon}
                  color={c.type === 'missed' ? colors.missed : colors.textSecondary}
                  size={18}
                />
                <Text style={[styles.callText, { color: colors.textPrimary }]}>{describe(c)}</Text>
                <SimBadge slot={c.simSlot} />
                {c.recordingId > 0 && (
                  <IconButton
                    icon="ic_play"
                    label={`${t('call.listen')}, ${describe(c)}`}
                    color={colors.accent}
                    onPress={() => setListening(c.recordingId)}
                  />
                )}
              </View>
            ))}
          <View style={styles.actions}>
            {entry.number !== '' && (
              <>
                <ActionButton icon="ic_message" label={t('call.message')} color={colors.accent} onPress={message} />
                {isUnanswered(entry) && (
                  <ActionButton
                    icon="ic_alarm"
                    label={t('call.remind')}
                    color={colors.accent}
                    onPress={() => onRemind(entry.number)}
                  />
                )}
                <ActionButton
                  icon="ic_info"
                  label={t('call.details')}
                  color={colors.textSecondary}
                  onPress={() => onDetails(entry)}
                />
              </>
            )}
            {!several && recorded && (
              <ActionButton
                icon="ic_play"
                label={t('call.listen')}
                color={colors.accent}
                onPress={() => setListening(entry.recordingId)}
              />
            )}
          </View>
        </>
      )}
      {expanded && listening > 0 && <AudioPlayer key={listening} id={listening} autoPlay />}
    </View>
  );

  return (
    <CardItem first={first} last={last}>
      {entry.number && swipeEnabled ? (
        <SwipeableRow onSwipeRight={call} onSwipeLeft={message}>
          {row}
        </SwipeableRow>
      ) : (
        row
      )}
    </CardItem>
  );
});

/** Çift SIM'de aramanın hangi SIM ile yapıldığı. */
function SimBadge({ slot }: { slot: number }) {
  const { colors } = useTheme();
  if (slot === 0) {
    return null;
  }
  return (
    <View accessibilityLabel={`SIM ${slot}`} style={[styles.sim, { borderColor: colors.textSecondary }]}>
      <Text style={[styles.simText, { color: colors.textSecondary }]}>{slot}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingRight: 6 },
  person: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: 66,
    paddingLeft: 16,
    paddingRight: 8,
  },
  check: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  texts: { flex: 1, gap: 2, paddingVertical: 10 },
  title: { fontSize: 17 },
  count: { fontSize: 14 },
  number: { fontSize: 14, paddingLeft: 74, paddingBottom: 4 },
  call: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 36, paddingLeft: 74, paddingRight: 14 },
  callText: { flex: 1, fontSize: 14 },
  sim: { width: 18, height: 18, borderWidth: 1, borderRadius: 4, alignItems: 'center', justifyContent: 'center' },
  simText: { fontSize: 11, lineHeight: 14 },
  actions: { flexDirection: 'row', paddingHorizontal: 20, paddingBottom: 8 },
  pressed: { opacity: 0.6 },
});
