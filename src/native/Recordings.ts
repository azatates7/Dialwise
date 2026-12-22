import NativeRecordings from '../specs/NativeRecordings';
import type { PlaybackProgress, Recording, RecordingQuery, StorageUsage } from '../specs/NativeRecordings';

export type { PlaybackProgress, Recording, RecordingQuery, StorageUsage };

export const Recordings = {
  /** Kaydı başlatır; mikrofon izni önceden alınmış olmalı. Başlatılamıyorsa false. */
  start: (callId: string) => NativeRecordings.startManual(callId),
  stop: (callId: string) => NativeRecordings.stopManual(callId),
  getRecordingCallId: () => NativeRecordings.getRecordingCallId(),

  list: async (query: RecordingQuery): Promise<Recording[]> => [...(await NativeRecordings.list(query))],
  remove: (ids: readonly number[]) => NativeRecordings.remove(ids),
  share: (ids: readonly number[]) => NativeRecordings.share(ids),
  getStorageUsage: () => NativeRecordings.getStorageUsage(),
  cleanUp: () => NativeRecordings.cleanUp(),

  play: (id: number) => NativeRecordings.play(id),
  pause: () => NativeRecordings.pause(),
  seekTo: (positionMs: number) => NativeRecordings.seekTo(positionMs),
  stopPlayback: (id: number) => NativeRecordings.stopPlayback(id),

  getAutoRecordContacts: async (): Promise<number[]> => [...(await NativeRecordings.getAutoRecordContacts())],
  setAutoRecordContact: (contactId: number, selected: boolean) =>
    NativeRecordings.setAutoRecordContact(contactId, selected),
  openNotificationSettings: () => NativeRecordings.openNotificationSettings(),

  onStarted: (handler: (callId: string) => void) => NativeRecordings.onRecordingStarted(handler),
  onStopped: (handler: () => void) => NativeRecordings.onRecordingStopped(handler),
  /** Kayıt eklendi, silindi veya arama geçmişiyle eşleşti. */
  onChanged: (handler: () => void) => NativeRecordings.onRecordingsChanged(handler),
  onProgress: (handler: (progress: PlaybackProgress) => void) => NativeRecordings.onPlaybackProgress(handler),
};
