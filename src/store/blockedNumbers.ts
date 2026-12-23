import { useEffect, useState, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import { BlockedNumber, BlockedNumbers } from '../native/BlockedNumbers';

export type BlockedState = {
  status: 'loading' | 'ready' | 'notDefault' | 'error';
  numbers: BlockedNumber[];
};

let state: BlockedState = { status: 'loading', numbers: [] };
let generation = 0;
const listeners = new Set<() => void>();
let subscription: { remove: () => void } | null = null;

export async function refreshBlockedNumbers(): Promise<void> {
  const current = ++generation;
  let next: BlockedState;
  try {
    next = { status: 'ready', numbers: await BlockedNumbers.list() };
  } catch (e) {
    next = { status: (e as { code?: string })?.code === 'E_NOT_DEFAULT' ? 'notDefault' : 'error', numbers: [] };
  }
  if (current === generation) {
    state = next;
    listeners.forEach(l => l());
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  if (!subscription) {
    refreshBlockedNumbers();
    // Liste sistemle ortak; başka bir uygulamada değişmiş olabilir.
    subscription = AppState.addEventListener('change', s => {
      if (s === 'active') {
        refreshBlockedNumbers();
      }
    });
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      subscription?.remove();
      subscription = null;
    }
  };
}

export function useBlockedNumbers(): BlockedState {
  return useSyncExternalStore(subscribe, () => state);
}

/** Verilen numaralardan engelli olanlar. Eşleştirmeyi sistem yapar (0555… = +90555…). */
export function useBlockedAmong(numbers: string[]): ReadonlySet<string> {
  const list = useBlockedNumbers();
  const [blocked, setBlocked] = useState<ReadonlySet<string>>(new Set());
  useEffect(() => {
    let active = true;
    const apply = (found: string[]) => active && setBlocked(new Set(found));
    if (list.status === 'ready' && list.numbers.length > 0) {
      BlockedNumbers.filterBlocked(numbers)
        .then(apply)
        .catch(() => undefined);
    } else {
      apply([]);
    }
    return () => {
      active = false;
    };
  }, [numbers, list]);
  return blocked;
}
