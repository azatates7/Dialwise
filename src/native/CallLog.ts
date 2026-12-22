import NativeCallLog from '../specs/NativeCallLog';
import type { CallLogEntry, CallLogQuery } from '../specs/NativeCallLog';

export type { CallLogEntry, CallLogQuery };

export const CallLog = {
  query: async (options: CallLogQuery): Promise<CallLogEntry[]> => [...(await NativeCallLog.query(options))],
  markMissedAsRead: () => NativeCallLog.markMissedAsRead(),
  onChanged: (handler: () => void) => NativeCallLog.onCallLogChanged(handler),
};
