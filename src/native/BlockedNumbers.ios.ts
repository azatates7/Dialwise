import type { BlockedNumber, BlockedNumbers as Shared } from './BlockedNumbers';

export type { BlockedNumber };

/** iPhone'un engelleme listesi uygulamalara kapalı. */
export const BlockedNumbers: typeof Shared = {
  list: async () => [],
  filterBlocked: async () => [],
  block: async () => false,
  unblock: async () => undefined,
};
