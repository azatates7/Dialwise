import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useI18n } from '../i18n';
import { Recordings } from '../native/Recordings';

const SPEEDS = [1, 1.5, 2];

export type Playback = {
  playing: boolean;
  positionMs: number;
  durationMs: number;
  speed: number;
  toggle: () => void;
  seek: (ms: number) => void;
  /** 1× → 1,5× → 2× → 1× */
  nextSpeed: () => void;
  stop: () => void;
};

/** Bir kaydın oynatılması. Aynı anda tek kayıt çalar. durationMs bilinmiyorsa 0; oynatma başlayınca dosyadan gelir. */
export function usePlayback(id: number, durationMs = 0): Playback {
  const { t } = useI18n();
  const [state, setState] = useState({ playing: false, positionMs: 0, durationMs });
  const [speed, setSpeed] = useState(1);
  // Kayıt henüz oynatıcıya yüklenmediyse seçilen konum, oynatma başlayınca uygulanır.
  const loaded = useRef(false);

  const stop = useCallback(() => {
    if (loaded.current) {
      loaded.current = false;
      Recordings.stopPlayback(id);
      setState(prev => ({ ...prev, playing: false, positionMs: 0 }));
    }
  }, [id]);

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
      if (loaded.current) {
        loaded.current = false;
        Recordings.stopPlayback(id);
      }
    };
  }, [id]);

  const play = async (fromMs: number) => {
    try {
      Recordings.setSpeed(speed);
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
  };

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

  return {
    ...state,
    speed,
    toggle: () => {
      if (state.playing) {
        Recordings.pause();
      } else {
        // Sona gelmiş kayıt baştan başlar.
        play(state.positionMs >= state.durationMs ? 0 : state.positionMs);
      }
    },
    seek: ms => {
      const positionMs = Math.min(Math.max(ms, 0), state.durationMs);
      setState(prev => ({ ...prev, positionMs }));
      if (loaded.current) {
        Recordings.seekTo(positionMs);
      }
    },
    nextSpeed: () => {
      const next = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length];
      setSpeed(next);
      if (loaded.current) {
        Recordings.setSpeed(next);
      }
    },
    stop,
  };
}
