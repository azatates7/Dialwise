import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { AudioState, CallControl, CallInfo, CallSummary, RedialInfo } from '../native/CallControl';

function upsert(list: CallInfo[], call: CallInfo): CallInfo[] {
  const index = list.findIndex(c => c.id === call.id);
  if (index < 0) {
    return [...list, call];
  }
  const next = [...list];
  next[index] = call;
  return next;
}

/** Aktif çağrılar, ses durumu, az önce biten görüşme ve bekleyen yeniden arama. Native event'lerle güncellenir. */
export function useActiveCalls() {
  const [calls, setCalls] = useState<CallInfo[]>(() => CallControl.getActiveCalls());
  const [audio, setAudio] = useState<AudioState>(() => CallControl.getAudioState());

  const [summary, setSummary] = useState<CallSummary | null>(() => CallControl.getCallSummary());

  const [redial, setRedial] = useState<RedialInfo | null>(() => CallControl.getRedial());

  useEffect(() => {
    const resync = () => {
      setCalls(CallControl.getActiveCalls());
      setAudio(CallControl.getAudioState());
    };

    const subs = [
      CallControl.onCallAdded(call => {
        setSummary(null);
        setRedial(null);
        setCalls(prev => upsert(prev, call));
      }),
      CallControl.onCallSummary(setSummary),
      CallControl.onRedial(setRedial),
      CallControl.onCallStateChanged(call => setCalls(prev => upsert(prev, call))),
      CallControl.onCallRemoved(id => setCalls(prev => prev.filter(c => c.id !== id))),
      CallControl.onAudioStateChanged(setAudio),
      AppState.addEventListener('change', state => {
        if (state === 'active') {
          resync();
        }
      }),
    ];
    // Abonelikten önce kaçmış olabilecek değişiklikleri yakalamak için.
    resync();

    return () => subs.forEach(s => s.remove());
  }, []);

  return { calls, audio, summary, redial };
}
