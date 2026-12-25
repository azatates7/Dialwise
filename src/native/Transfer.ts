import { Share } from 'react-native';
import NativeTransfer from '../specs/NativeTransfer';

export const CANCELLED = -1;

export const Transfer = {
  exportNotes: () => NativeTransfer.exportNotes(),
  importNotes: () => NativeTransfer.importNotes(),
  exportContacts: (format: 'vcf' | 'txt') => NativeTransfer.exportContacts(format),
  findInFile: () => NativeTransfer.findInFile(),
  findInPending: () => NativeTransfer.findInPending(),
  findInSim: () => NativeTransfer.findInSim(),
  importFound: (type: string, name: string) => NativeTransfer.importFound(type, name),
  shareCards: (ids: readonly number[]) => NativeTransfer.shareCards(ids),
  shareText: async (message: string) => {
    await Share.share({ message });
  },
};
