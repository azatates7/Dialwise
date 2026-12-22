import type { CodegenTypes, TurboModule } from 'react-native';
import { TurboModuleRegistry } from 'react-native';

export type Recording = {
  id: number;
  /** Gizli numarada boş. */
  number: string;
  /** Rehberdeki güncel ad; kayıtlı değilse boş. */
  name: string;
  /** 'in' | 'out' */
  direction: string;
  /** Görüşmenin başladığı an (epoch ms). */
  date: number;
  durationMs: number;
  sizeBytes: number;
};

export type RecordingQuery = {
  limit: number;
  offset: number;
  /** 'in' | 'out'; verilmezse ikisi de. */
  direction?: string;
  /** Yalnızca bu numaralarla yapılan aramalar. */
  numbers?: ReadonlyArray<string>;
};

export type StorageUsage = { count: number; bytes: number };

export type PlaybackProgress = { id: number; playing: boolean; positionMs: number; durationMs: number };

export interface Spec extends TurboModule {
  /** Süren görüşmeyi kaydetmeye başlar. Mikrofon izni yoksa hata, başlatılamıyorsa false. */
  startManual(callId: string): Promise<boolean>;
  stopManual(callId: string): void;
  /** Şu an kaydedilen çağrının id'si; kayıt yoksa null. */
  getRecordingCallId(): string | null;

  /** Yeniden eskiye. */
  list(query: RecordingQuery): Promise<ReadonlyArray<Recording>>;
  /** Ses dosyalarını ve kayıt bilgilerini kalıcı olarak siler. Silinemeyen varsa hata verir. */
  remove(ids: ReadonlyArray<number>): Promise<void>;
  /** Sistemin paylaşma ekranını açar. */
  share(ids: ReadonlyArray<number>): Promise<void>;
  getStorageUsage(): Promise<StorageUsage>;
  /** "Eski kayıtları sil" ayarını hemen uygular. */
  cleanUp(): void;

  /** Aynı kayıt duraklatılmışsa kaldığı yerden sürer. */
  play(id: number): Promise<void>;
  pause(): void;
  seekTo(positionMs: number): void;
  /** Yalnızca bu kayıt çalıyorsa durdurur. */
  stopPlayback(id: number): void;

  /** Otomatik kayıt için seçilen kişilerin id'leri. */
  getAutoRecordContacts(): Promise<ReadonlyArray<number>>;
  setAutoRecordContact(contactId: number, selected: boolean): Promise<void>;
  /** Kayıt bildiriminin sistem ayarını açar. */
  openNotificationSettings(): void;

  readonly onRecordingStarted: CodegenTypes.EventEmitter<string>;
  readonly onRecordingStopped: CodegenTypes.EventEmitter<void>;
  /** Kayıt listesi değişti: eklendi, silindi veya arama geçmişiyle eşleşti. */
  readonly onRecordingsChanged: CodegenTypes.EventEmitter<void>;
  readonly onPlaybackProgress: CodegenTypes.EventEmitter<PlaybackProgress>;
}

export default TurboModuleRegistry.getEnforcing<Spec>('Recordings');
