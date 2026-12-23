import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { CallLog, CallLogEntry } from '../native/CallLog';
import { Contacts } from '../native/Contacts';
import { DialerRole } from '../native/DialerRole';
import { Recordings } from '../native/Recordings';
import { hasCallLogPermission, requestCallLogPermission } from '../native/Permissions';

const PAGE_SIZE = 50;
// Native modülün tek sorguda döndürdüğü üst sınır.
const MAX_RELOAD = 500;

export type CallLogStatus = 'loading' | 'notDefault' | 'ready' | 'denied' | 'error';

export type CallFilter = 'missed' | 'incoming' | 'outgoing';

type State = { status: CallLogStatus; entries: CallLogEntry[]; hasMore: boolean };

type Options = {
  /** Verilmezse tüm aramalar. */
  type?: CallFilter;
  /** Yalnızca bu numaralar. Her çizimde yeni dizi verilirse liste sürekli yenilenir; useMemo kullanın. */
  numbers?: string[];
};

/** Sistem arama geçmişi. Geçmiş veya rehber değişince ve uygulama öne gelince yenilenir. */
export function useCallLog({ type, numbers }: Options = {}) {
  const [state, setState] = useState<State>({ status: 'loading', entries: [], hasMore: false });
  const loaded = useRef(0);
  // Her yenileme bu sayacı artırır; eski sorguların geç gelen sonuçları atılır.
  const generation = useRef(0);
  const loadingMore = useRef(false);

  const query = useCallback(
    (limit: number, offset: number) =>
      CallLog.query({ limit, offset, ...(type ? { type } : {}), ...(numbers ? { numbers } : {}) }),
    [type, numbers],
  );

  const reload = useCallback(async () => {
    const current = ++generation.current;
    loadingMore.current = false;
    const apply = (next: State) => {
      if (current === generation.current) {
        loaded.current = next.entries.length;
        setState(next);
      }
    };
    try {
      // Play politikası: arama geçmişi yalnızca varsayılan telefon uygulamasıyken istenir ve okunur.
      if (!DialerRole.isDefault()) {
        apply({ status: 'notDefault', entries: [], hasMore: false });
        return;
      }
      if (!(await hasCallLogPermission())) {
        apply({ status: 'denied', entries: [], hasMore: false });
        return;
      }
      // Kullanıcı aşağı kaydırmışsa yenileme listeyi kısaltmasın.
      const limit = Math.min(Math.max(loaded.current, PAGE_SIZE), MAX_RELOAD);
      const entries = await query(limit, 0);
      apply({ status: 'ready', entries, hasMore: entries.length === limit });
    } catch {
      apply({ status: 'error', entries: [], hasMore: false });
    }
  }, [query]);

  const loadMore = useCallback(async () => {
    if (!state.hasMore || loadingMore.current) {
      return;
    }
    const current = generation.current;
    loadingMore.current = true;
    try {
      const page = await query(PAGE_SIZE, loaded.current);
      if (current !== generation.current) {
        return;
      }
      loaded.current += page.length;
      setState(prev => {
        const known = new Set(prev.entries.map(e => e.id));
        return {
          status: 'ready',
          entries: [...prev.entries, ...page.filter(e => !known.has(e.id))],
          hasMore: page.length === PAGE_SIZE,
        };
      });
    } catch {
      // Yüklenen satırlar kalır; kullanıcı tekrar kaydırınca yeniden denenir.
    } finally {
      if (current === generation.current) {
        loadingMore.current = false;
      }
    }
  }, [query, state.hasMore]);

  useEffect(() => {
    const invalidate = generation;
    loaded.current = 0;
    reload();
    const subs = [
      CallLog.onChanged(reload),
      Contacts.onChanged(reload),
      Recordings.onChanged(reload),
      AppState.addEventListener('change', s => {
        if (s === 'active') {
          reload();
        }
      }),
    ];
    return () => {
      invalidate.current++;
      subs.forEach(s => s.remove());
    };
  }, [reload]);

  const requestPermission = useCallback(async () => {
    if (DialerRole.isDefault() || (await DialerRole.request())) {
      await requestCallLogPermission();
    }
    await reload();
  }, [reload]);

  return { ...state, reload, loadMore, requestPermission };
}
