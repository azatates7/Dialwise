import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { CallLog } from '../native/CallLog';

/** Görülmemiş cevapsız arama sayısı. Son aramalar açılınca native taraf sıfırlar. */
export function useMissedCount(): number {
  const [count, setCount] = useState(0);
  useEffect(() => {
    let active = true;
    const read = () => {
      CallLog.countNewMissed()
        .then(next => active && setCount(next))
        .catch(() => undefined);
    };
    read();
    const subs = [
      CallLog.onChanged(read),
      // İzin yeni verilmiş olabilir.
      AppState.addEventListener('change', state => state === 'active' && read()),
    ];
    return () => {
      active = false;
      subs.forEach(s => s.remove());
    };
  }, []);
  return count;
}
