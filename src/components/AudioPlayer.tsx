import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, GestureResponderEvent, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useI18n } from '../i18n';
import { Recordings } from '../native/Recordings';
import { formatTimer } from '../screens/incall/callState';
import { useTheme } from '../theme';
import { IconButton } from './IconButton';

const STEP_MS = 10_000;

type Props = {
  id: number;
  /** Bilinmiyorsa 0; oynatma başlayınca dosyadan gelir. */
  durationMs?: number;
  autoPlay?: boolean;
};

/** Satır içi oynatıcı: oynat/duraklat, sürüklenebilir çubuk, süre. Aynı anda tek kayıt çalar. */
export function AudioPlayer({ id, durationMs = 0, autoPlay = false }: Props) {
  const { colors } = useTheme();
  const { t } = useI18n();
  const [state, setState] = useState({ playing: false, positionMs: 0, durationMs });
  const [width, setWidth] = useState(0);
  // Parmak çubuktayken gösterilen konum; bırakınca oraya atlanır.
  const [dragMs, setDragMs] = useState<number | null>(null);
  // Kayıt henüz oynatıcıya yüklenmediyse seçilen konum, oynatma başlayınca uygulanır.
  const loaded = useRef(false);

  useEffect(() => {
    const sub = Recordings.onProgress(p => {
      if (p.id === id) {
        setState({ playing: p.playing, positionMs: p.positionMs, durationMs: p.durationMs });
      } else {
        // Başka bir kayıt başladı; oynatıcı artık onda.
        loaded.current = false;
        setState(prev => (prev.playing ? { ...prev, playing: false } : prev));
      }
    });
    return () => {
      sub.remove();
      Recordings.stopPlayback(id);
    };
  }, [id]);

  const play = useCallback(
    async (fromMs: number) => {
      try {
        await Recordings.play(id);
        if (!loaded.current) {
          loaded.current = true;
          if (fromMs > 0) {
            Recordings.seekTo(fromMs);
          }
        }
        setState(prev => ({ ...prev, playing: true }));
      } catch {
        Alert.alert(t('records.playFailed'));
      }
    },
    [id, t],
  );

  const started = useRef(false);
  useEffect(() => {
    if (autoPlay && !started.current) {
      started.current = true;
      play(0);
    }
  }, [autoPlay, play]);

  // Ekrandan ayrılınca ses arkada sürmesin.
  const playing = useRef(false);
  playing.current = state.playing;
  useFocusEffect(
    useCallback(
      () => () => {
        if (playing.current) {
          Recordings.pause();
        }
      },
      [],
    ),
  );

  const clamp = (ms: number) => Math.min(Math.max(ms, 0), state.durationMs);
  const seek = (ms: number) => {
    const positionMs = clamp(ms);
    setState(prev => ({ ...prev, positionMs }));
    if (loaded.current) {
      Recordings.seekTo(positionMs);
    }
  };
  const positionOf = (e: GestureResponderEvent) =>
    width > 0 ? clamp((e.nativeEvent.locationX / width) * state.durationMs) : 0;

  const shownMs = dragMs ?? state.positionMs;
  const ratio = state.durationMs > 0 ? Math.min(shownMs / state.durationMs, 1) : 0;
  const time = [styles.time, { color: colors.textSecondary }];

  return (
    <View style={styles.player}>
      <IconButton
        icon={state.playing ? 'ic_pause' : 'ic_play'}
        label={t(state.playing ? 'records.pause' : 'records.play')}
        color={colors.accent}
        onPress={() => {
          if (state.playing) {
            Recordings.pause();
          } else {
            // Sona gelmiş kayıt baştan başlar.
            play(state.positionMs >= state.durationMs ? 0 : state.positionMs);
          }
        }}
      />
      <Text style={time}>{formatTimer(shownMs / 1000)}</Text>
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={t('records.position')}
        accessibilityValue={{ text: `${formatTimer(shownMs / 1000)} / ${formatTimer(state.durationMs / 1000)}` }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={e =>
          seek(state.positionMs + (e.nativeEvent.actionName === 'increment' ? STEP_MS : -STEP_MS))
        }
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
        style={styles.touch}>
        <View pointerEvents="none" style={[styles.track, { backgroundColor: colors.surfaceVariant }]}>
          <View style={[styles.fill, { width: `${ratio * 100}%`, backgroundColor: colors.accent }]} />
        </View>
        <View pointerEvents="none" style={[styles.thumb, { left: `${ratio * 100}%`, backgroundColor: colors.accent }]} />
      </View>
      <Text style={time}>{formatTimer(state.durationMs / 1000)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  player: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 8, paddingRight: 20 },
  time: { fontSize: 13, fontVariant: ['tabular-nums'] },
  touch: { flex: 1, height: 44, justifyContent: 'center' },
  track: { height: 4, borderRadius: 2, overflow: 'hidden' },
  fill: { height: 4 },
  thumb: { position: 'absolute', top: 15, width: 14, height: 14, borderRadius: 7, marginLeft: -7 },
});
