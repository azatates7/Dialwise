import NativeBlockedNumbers from '../specs/NativeBlockedNumbers';
import type { BlockedNumber } from '../specs/NativeBlockedNumbers';

export type { BlockedNumber };

export const BlockedNumbers = {
  list: async (): Promise<BlockedNumber[]> => [...(await NativeBlockedNumbers.list())],
  filterBlocked: async (numbers: string[]): Promise<string[]> => [
    ...(await NativeBlockedNumbers.filterBlocked(numbers)),
  ],
  /** Numara zaten engelliyse false. */
  block: (number: string) => NativeBlockedNumbers.block(number),
  unblock: (number: string) => NativeBlockedNumbers.unblock(number),
};
