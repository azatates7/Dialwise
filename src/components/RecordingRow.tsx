import React, { memo, useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { usePlayback } from '../hooks/UsePlayback';
import { formatBytes, formatDuration, formatTime, useI18n, useWhen } from '../i18n';
import { formatPhone } from '../native/CallControl';
import type { Recording } from '../native/Recordings';
import { useTheme } from '../theme';
import { AudioPlayer } from './AudioPlayer';
import { CardItem } from './CardItem';
import { Icon } from './Icon';
import { IconButton } from './IconButton';
import { PlayerControls } from './PlayerControls';

type Props = {
  recording: Recording;
  first: boolean;
  last: boolean;
  expanded: boolean;
  /** Çoklu seçim sürüyorsa seçili olup olmadığı, sürmüyorsa null. */
  selected?: boolean | null;
  /** Listede gün başlığı yoksa satırda gün de yazılır. */
  showDay?: boolean;
  onPress: (id: number) => void;
  onLongPress?: (id: number) => void;
  onDelete: (ids: readonly number[]) => void;
};

/** Kayıt satırı. Yuvarlak düğme çalar, satıra dokunmak oynatıcıyı açıp kapatır. */
export const RecordingRow = memo(function RecordingRowView(props: Props) {
  const { recording, first, last, expanded, selected = null, showDay, onPress, onLongPress, onDelete } = props;
  const { id, name, number, date, durationMs, silence } = recording;
  const { colors } = useTheme();
  const { t, lang } = useI18n();
  const when = useWhen();
  const playback = usePlayback(id, durationMs);
  const { stop } = playback;
  useEffect(() => {
    if (!expanded) {
      stop();
    }
  }, [expanded, stop]);

  const title = name || formatPhone(number) || t('call.private');
  const details = [
    t(recording.direction === 'out' ? 'call.type.outgoing' : 'call.type.incoming'),
    showDay ? when(date) : formatTime(new Date(date), lang),
    formatDuration(durationMs / 1000, lang),
    ...(expanded ? [formatBytes(recording.sizeBytes, lang)] : []),
  ].join(' · ');
  const reason = silence === 'blocked' ? t('records.blocked') : silence === 'empty' ? t('records.silent') : null;
  const press = () => onPress(id);

  const button = () => {
    if (selected) {
      return <RoundIcon icon="ic_check" color={colors.onAccent} background={colors.accent} />;
    }
    if (reason) {
      return <RoundIcon icon="ic_mic_off" color={colors.callRed} background={colors.redSoft} />;
    }
    const icon = playback.playing ? 'ic_pause' : 'ic_play';
    if (selected !== null) {
      return <RoundIcon icon={icon} color={colors.accent} background={colors.accentSoft} />;
    }
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${t(playback.playing ? 'records.pause' : 'records.play')}, ${title}`}
        hitSlop={8}
        onPress={() => {
          if (!expanded) {
            press();
          }
          playback.toggle();
        }}
        style={({ pressed }) => pressed && styles.pressed}
      >
        <RoundIcon
          icon={icon}
          color={expanded ? colors.onAccent : colors.accent}
          background={expanded ? colors.accent : colors.accentSoft}
        />
      </Pressable>
    );
  };

  return (
    <CardItem first={first} last={last} style={selected && { backgroundColor: colors.surfaceVariant }}>
      <View style={styles.row}>
        {button()}
        <Pressable
          accessibilityRole={selected === null ? 'button' : 'checkbox'}
          accessibilityLabel={[title, details, ...(reason ? [reason] : [])].join(', ')}
          accessibilityState={selected === null ? { expanded } : { checked: selected }}
          onPress={press}
          onLongPress={onLongPress && (() => onLongPress(id))}
          style={({ pressed }) => [styles.texts, pressed && styles.pressed]}
        >
          <Text style={[styles.title, { color: colors.textPrimary }]} numberOfLines={1}>
            {title}
          </Text>
          <Text style={{ color: colors.textSecondary }}>{details}</Text>
          {reason && !expanded && <Text style={{ color: colors.callRed }}>{t('records.noSound')}</Text>}
        </Pressable>
        {selected === null && (
          <IconButton
            icon="ic_delete"
            label={`${t('records.delete')}, ${title}`}
            color={colors.textSecondary}
            onPress={() => onDelete([id])}
          />
        )}
      </View>
      {expanded && reason && (
        <>
          <Text style={[styles.reason, { color: colors.callRed }]}>{reason}</Text>
          <AudioPlayer id={id} durationMs={durationMs} />
        </>
      )}
      {expanded && !reason && <PlayerControls playback={playback} />}
    </CardItem>
  );
});

type RoundIconProps = { icon: React.ComponentProps<typeof Icon>['name']; color: string; background: string };

function RoundIcon({ icon, color, background }: RoundIconProps) {
  return (
    <View style={[styles.round, { backgroundColor: background }]}>
      <Icon name={icon} color={color} size={24} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 66, paddingLeft: 16, paddingRight: 4 },
  round: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  texts: { flex: 1, gap: 2, paddingVertical: 11 },
  title: { fontSize: 17 },
  reason: { paddingHorizontal: 20, paddingBottom: 4 },
  pressed: { opacity: 0.6 },
});
