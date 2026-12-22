import { useEffect, useState } from 'react';
import { Recordings } from '../native/Recordings';

/** Şu an kaydedilen çağrının id'si; kayıt yoksa null. */
export function useRecordingCall(): string | null {
  const [callId, setCallId] = useState(Recordings.getRecordingCallId);

  useEffect(() => {
    const subs = [Recordings.onStarted(setCallId), Recordings.onStopped(() => setCallId(null))];
    // İlk çizimle abonelik arasında başlayan kaydı kaçırmamak için yeniden okunur.
    setCallId(Recordings.getRecordingCallId());
    return () => subs.forEach(s => s.remove());
  }, []);

  return callId;
}
