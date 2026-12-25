import NativeRecordings from '../specs/NativeRecordings';
import type { PlaybackProgress, Recording, RecordingQuery, StorageUsage } from '../specs/NativeRecordings';

export type { PlaybackProgress, Recording, RecordingQuery, StorageUsage };

export const Recordings = {
  list: async (query: RecordingQuery): Promise<Recording[]> => [...(await NativeRecordings.list(query))],
  remove: (ids: readonly number[]) => NativeRecordings.remove(ids),
  getStorageUsage: () => NativeRecordings.getStorageUsage(),
  cleanUp: () => NativeRecordings.cleanUp(),

  play: (id: number) => NativeRecordings.play(id),
  pause: () => NativeRecordings.pause(),
  seekTo: (positionMs: number) => NativeRecordings.seekTo(positionMs),
  setSpeed: (speed: number) => NativeRecordings.setSpeed(speed),
  stopPlayback: (id: number) => NativeRecordings.stopPlayback(id),

  getAutoRecordContacts: async (): Promise<number[]> => [...(await NativeRecordings.getAutoRecordContacts())],
  setAutoRecordContact: (contactId: number, selected: boolean) =>
    NativeRecordings.setAutoRecordContact(contactId, selected),
  openNotificationSettings: () => NativeRecordings.openNotificationSettings(),

  getHelperStatus: () => NativeRecordings.getHelperStatus(),
  openHelper: () => NativeRecordings.openHelper(),

  /** Kayıt eklendi, silindi veya arama geçmişiyle eşleşti. */
  onChanged: (handler: () => void) => NativeRecordings.onRecordingsChanged(handler),
  onProgress: (handler: (progress: PlaybackProgress) => void) => NativeRecordings.onPlaybackProgress(handler),
};
