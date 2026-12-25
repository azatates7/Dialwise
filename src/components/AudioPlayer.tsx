import React, { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { usePlayback } from '../hooks/UsePlayback';
import { useI18n } from '../i18n';
import { useTheme } from '../theme';
import { IconButton } from './IconButton';
import { PlayerControls } from './PlayerControls';

type Props = { id: number; durationMs?: number; autoPlay?: boolean };

/** Kendi oynat düğmesi olan oynatıcı; Son aramalar'da ve sessiz görünen kayıtlarda kullanılır. */
export function AudioPlayer({ id, durationMs, autoPlay = false }: Props) {
  const { colors } = useTheme();
  const { t } = useI18n();
  const playback = usePlayback(id, durationMs);

  const started = useRef(false);
  useEffect(() => {
    if (autoPlay && !started.current) {
      started.current = true;
      playback.toggle();
    }
  });

  return (
    <View style={styles.player}>
      <IconButton
        icon={playback.playing ? 'ic_pause' : 'ic_play'}
        label={t(playback.playing ? 'records.pause' : 'records.play')}
        color={colors.accent}
        onPress={playback.toggle}
      />
      <View style={styles.controls}>
        <PlayerControls playback={playback} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  player: { flexDirection: 'row', alignItems: 'flex-start', paddingLeft: 8 },
  controls: { flex: 1, marginLeft: -12 },
});
