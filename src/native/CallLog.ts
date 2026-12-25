import NativeCallLog from '../specs/NativeCallLog';
import type { CallLogEntry, CallLogQuery } from '../specs/NativeCallLog';

export type { CallLogEntry, CallLogQuery };

export const CallLog = {
  query: async (options: CallLogQuery): Promise<CallLogEntry[]> => [...(await NativeCallLog.query(options))],
  remove: (ids: readonly number[]) => NativeCallLog.remove(ids),
  markMissedAsRead: () => NativeCallLog.markMissedAsRead(),
  countNewMissed: () => NativeCallLog.countNewMissed(),
  onChanged: (handler: () => void) => NativeCallLog.onCallLogChanged(handler),
};
