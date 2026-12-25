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
  /** '' ses var | 'blocked' Android mikrofonu kapattı | 'empty' mikrofon açıktı ama ses gelmedi */
  silence: string;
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
  /** Yeniden eskiye. */
  list(query: RecordingQuery): Promise<ReadonlyArray<Recording>>;
  /** Ses dosyalarını ve kayıt bilgilerini kalıcı olarak siler. Silinemeyen varsa hata verir. */
  remove(ids: ReadonlyArray<number>): Promise<void>;
  getStorageUsage(): Promise<StorageUsage>;
  /** "Eski kayıtları sil" ayarını hemen uygular. */
  cleanUp(): void;

  /** Aynı kayıt duraklatılmışsa kaldığı yerden sürer. */
  play(id: number): Promise<void>;
  pause(): void;
  seekTo(positionMs: number): void;
  /** Oynatma hızı; 1 normal. Sonraki kayıtlarda da geçerlidir. */
  setSpeed(speed: number): void;
  /** Yalnızca bu kayıt çalıyorsa durdurur. */
  stopPlayback(id: number): void;

  /** Otomatik kayıt için seçilen kişilerin id'leri. */
  getAutoRecordContacts(): Promise<ReadonlyArray<number>>;
  setAutoRecordContact(contactId: number, selected: boolean): Promise<void>;
  /** Kayıt bildiriminin sistem ayarını açar. */
  openNotificationSettings(): void;

  /** Ayrı kurulan kayıt yardımcısı: 'none' kurulu değil | 'setup' izinleri eksik | 'ready' */
  getHelperStatus(): Promise<string>;
  openHelper(): void;

  /** Kayıt listesi değişti: eklendi, silindi veya arama geçmişiyle eşleşti. */
  readonly onRecordingsChanged: CodegenTypes.EventEmitter<void>;
  readonly onPlaybackProgress: CodegenTypes.EventEmitter<PlaybackProgress>;
}

export default TurboModuleRegistry.getEnforcing<Spec>('Recordings');
