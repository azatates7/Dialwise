import { useCallback, useEffect, useRef, useState } from 'react';
import { Contacts } from '../native/Contacts';
import { Recording, Recordings } from '../native/Recordings';

const PAGE_SIZE = 50;
// Native modülün tek sorguda döndürdüğü üst sınır.
const MAX_RELOAD = 500;

type State = { status: 'loading' | 'ready' | 'error'; recordings: Recording[]; hasMore: boolean };

type Options = {
  direction?: 'in' | 'out';
  /** Yalnızca bu numaralar. Her çizimde yeni dizi verilirse liste sürekli yenilenir; useMemo kullanın. */
  numbers?: string[];
};

/** Ses kayıtları, yeniden eskiye. Kayıtlar veya rehber değişince yenilenir. */
export function useRecordings({ direction, numbers }: Options = {}) {
  const [state, setState] = useState<State>({ status: 'loading', recordings: [], hasMore: false });
  // Her yenileme bu sayacı artırır; eski sorguların geç gelen sonuçları atılır.
  const generation = useRef(0);
  const loaded = useRef(0);
  const loadingMore = useRef(false);

  const query = useCallback(
    (limit: number, offset: number) =>
      Recordings.list({ limit, offset, ...(direction ? { direction } : {}), ...(numbers ? { numbers } : {}) }),
    [direction, numbers],
  );

  const reload = useCallback(async () => {
    const current = ++generation.current;
    let next: State;
    try {
      // Kullanıcı aşağı kaydırmışsa yenileme listeyi kısaltmasın.
      const limit = Math.min(Math.max(loaded.current, PAGE_SIZE), MAX_RELOAD);
      const recordings = await query(limit, 0);
      next = { status: 'ready', recordings, hasMore: recordings.length === limit };
    } catch {
      next = { status: 'error', recordings: [], hasMore: false };
    }
    if (current === generation.current) {
      loaded.current = next.recordings.length;
      setState(next);
    }
  }, [query]);

  const loadMore = useCallback(async () => {
    if (!state.hasMore || loadingMore.current) {
      return;
    }
    const current = generation.current;
    loadingMore.current = true;
    const page = await query(PAGE_SIZE, loaded.current).catch(() => null);
    loadingMore.current = false;
    if (page && current === generation.current) {
      loaded.current += page.length;
      setState(prev => ({
        status: 'ready',
        recordings: [...prev.recordings, ...page],
        hasMore: page.length === PAGE_SIZE,
      }));
    }
  }, [query, state.hasMore]);

  useEffect(() => {
    const invalidate = generation;
    loaded.current = 0;
    reload();
    const subs = [Recordings.onChanged(reload), Contacts.onChanged(reload)];
    return () => {
      invalidate.current++;
      subs.forEach(s => s.remove());
    };
  }, [reload]);

  return { ...state, reload, loadMore };
}
