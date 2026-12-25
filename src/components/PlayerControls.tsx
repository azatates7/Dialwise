import React, { useState } from 'react';
import { GestureResponderEvent, Pressable, StyleSheet, Text, View } from 'react-native';
import type { Playback } from '../hooks/UsePlayback';
import { useI18n } from '../i18n';
import { formatTimer } from '../screens/incall/callState';
import { useTheme } from '../theme';

const STEP_MS = 10_000;

/** Sürüklenebilir çubuk, süre, 10 saniye geri / ileri ve hız. */
export function PlayerControls({ playback }: { playback: Playback }) {
  const { positionMs, durationMs, speed, seek, nextSpeed } = playback;
  const { colors } = useTheme();
  const { t, lang } = useI18n();
  const [width, setWidth] = useState(0);
  // Parmak çubuktayken gösterilen konum; bırakınca oraya atlanır.
  const [dragMs, setDragMs] = useState<number | null>(null);

  const positionOf = (e: GestureResponderEvent) =>
    width > 0 ? Math.min(Math.max((e.nativeEvent.locationX / width) * durationMs, 0), durationMs) : 0;
  const shownMs = dragMs ?? positionMs;
  const ratio = durationMs > 0 ? Math.min(shownMs / durationMs, 1) : 0;
  const time = [styles.time, { color: colors.textSecondary }];
  const speedText = `${lang === 'tr' ? String(speed).replace('.', ',') : speed}×`;

  return (
    <View style={styles.player}>
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={t('records.position')}
        accessibilityValue={{ text: `${formatTimer(shownMs / 1000)} / ${formatTimer(durationMs / 1000)}` }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={e => seek(positionMs + (e.nativeEvent.actionName === 'increment' ? STEP_MS : -STEP_MS))}
        onLayout={e => setWidth(e.nativeEvent.layout.width)}
        onStartShouldSetResponder={() => true}
        // Sürüklerken liste kaymasın, satır kaydırma hareketi başlamasın.
        onResponderTerminationRequest={() => false}
        onResponderGrant={e => setDragMs(positionOf(e))}
        onResponderMove={e => setDragMs(positionOf(e))}
        onResponderRelease={e => {
          seek(positionOf(e));
          setDragMs(null);
        }}
        onResponderTerminate={() => setDragMs(null)}
        style={styles.touch}
      >
        <View pointerEvents="none" style={[styles.track, { backgroundColor: colors.surfaceVariant }]}>
          <View style={[styles.fill, { width: `${ratio * 100}%`, backgroundColor: colors.accent }]} />
        </View>
        <View
          pointerEvents="none"
          style={[styles.thumb, { left: `${ratio * 100}%`, backgroundColor: colors.accent }]}
        />
      </View>
      <View style={styles.row}>
        <Text style={time}>{formatTimer(shownMs / 1000)}</Text>
        <View style={styles.buttons}>
          <Chip text={t('records.back')} label={t('records.backLabel')} onPress={() => seek(positionMs - STEP_MS)} />
          <Chip text={speedText} label={t('records.speed', { speed: speedText })} onPress={nextSpeed} />
          <Chip
            text={t('records.forward')}
            label={t('records.forwardLabel')}
            onPress={() => seek(positionMs + STEP_MS)}
          />
        </View>
        <Text style={[time, styles.total]}>{formatTimer(durationMs / 1000)}</Text>
      </View>
    </View>
  );
}

function Chip({ text, label, onPress }: { text: string; label: string; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      onPress={onPress}
      style={({ pressed }) => [styles.chip, { backgroundColor: colors.surfaceVariant }, pressed && styles.pressed]}
    >
      <Text maxFontSizeMultiplier={1.2} style={[styles.chipText, { color: colors.textPrimary }]}>
        {text}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  player: { paddingHorizontal: 20, paddingBottom: 14 },
  touch: { height: 36, justifyContent: 'center' },
  track: { height: 5, borderRadius: 3, overflow: 'hidden' },
  fill: { height: 5 },
  thumb: { position: 'absolute', top: 10, width: 16, height: 16, borderRadius: 8, marginLeft: -8 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  buttons: { flexDirection: 'row', gap: 8 },
  chip: { minHeight: 36, borderRadius: 18, paddingHorizontal: 12, justifyContent: 'center' },
  chipText: { fontSize: 14, fontWeight: '600' },
  time: { minWidth: 40, fontSize: 14, fontVariant: ['tabular-nums'] },
  total: { textAlign: 'right' },
  pressed: { opacity: 0.6 },
});
