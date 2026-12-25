import type { PlaybackProgress, Recording, RecordingQuery, Recordings as Shared, StorageUsage } from './Recordings';

export type { PlaybackProgress, Recording, RecordingQuery, StorageUsage };

const nothing = () => undefined;
const done = async () => undefined;
const never = () => ({ remove: nothing });

/** iPhone'da arama kaydı yok. */
export const Recordings: typeof Shared = {
  list: async () => [],
  remove: done,
  getStorageUsage: async () => ({ count: 0, bytes: 0 }),
  cleanUp: nothing,
  play: done,
  pause: nothing,
  seekTo: nothing,
  setSpeed: nothing,
  stopPlayback: nothing,
  getAutoRecordContacts: async () => [],
  setAutoRecordContact: done,
  openNotificationSettings: nothing,
  getHelperStatus: async () => 'none',
  openHelper: nothing,
  onChanged: never,
  onProgress: never,
};
