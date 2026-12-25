import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { CallLog, CallLogEntry } from '../native/CallLog';
import { DialerRole } from '../native/DialerRole';
import { hasCallLogPermission } from '../native/Permissions';

const NONE: CallLogEntry[] = [];

/** Son [limit] arama; geçmiş değişince yenilenir. Kapalıyken veya izin yokken boştur ve geçmiş okunmaz. */
export function useCallEntries(enabled: boolean, limit: number, type?: 'outgoing'): CallLogEntry[] {
  const [entries, setEntries] = useState<CallLogEntry[]>(NONE);

  useEffect(() => {
    if (!enabled) {
      setEntries(NONE);
      return undefined;
    }
    let active = true;
    const load = async () => {
      let next = NONE;
      try {
        if (DialerRole.isDefault() && (await hasCallLogPermission())) {
          next = await CallLog.query({ limit, offset: 0, ...(type ? { type } : {}) });
        }
      } catch {
        // Geçmiş okunamadı: bölüm görünmez.
      }
      if (active) {
        setEntries(next);
      }
    };
    load();
    const subs = [
      CallLog.onChanged(load),
      // İzin yeni verilmiş olabilir.
      AppState.addEventListener('change', state => {
        if (state === 'active') {
          load();
        }
      }),
    ];
    return () => {
      active = false;
      subs.forEach(s => s.remove());
    };
  }, [enabled, limit, type]);

  return entries;
}
