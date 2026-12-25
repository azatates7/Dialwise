import type { CallLog as Shared, CallLogEntry, CallLogQuery } from './CallLog';

export type { CallLogEntry, CallLogQuery };

/** iPhone arama geçmişini vermez. */
export const CallLog: typeof Shared = {
  query: async () => [],
  remove: async () => undefined,
  markMissedAsRead: () => undefined,
  countNewMissed: async () => 0,
  onChanged: () => ({ remove: () => undefined }),
};
