import { useSyncExternalStore } from 'react';

/** Listenin en üstündeki harf. Ekranın state'i değildir: harf değişince yalnızca başlık ve dizin yeniden çizilir. */
export type ActiveLetter = {
  get: () => string | null;
  set: (letter: string | null) => void;
  subscribe: (listener: () => void) => () => void;
};

export function createActiveLetter(): ActiveLetter {
  let current: string | null = null;
  const listeners = new Set<() => void>();
  return {
    get: () => current,
    set: letter => {
      if (letter !== current) {
        current = letter;
        listeners.forEach(l => l());
      }
    },
    subscribe: listener => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

export const useActiveLetter = (store: ActiveLetter) => useSyncExternalStore(store.subscribe, store.get);

/** Yalnızca bu harf etkin olunca veya etkinliği bitince yeniden çizer. */
export const useIsActiveLetter = (store: ActiveLetter, letter: string) =>
  useSyncExternalStore(store.subscribe, () => store.get() === letter);
