import type { CodegenTypes, TurboModule } from 'react-native';
import { TurboModuleRegistry } from 'react-native';

export type CallLogQuery = {
  /** 'missed' | 'incoming' (reddedilenler dahil) | 'outgoing'. Verilmezse tümü. */
  type?: string;
  /** Yalnızca bu numaralarla yapılan aramalar (bir kişinin tüm numaraları olabilir). */
  numbers?: ReadonlyArray<string>;
  limit: number;
  offset: number;
};

export type CallLogEntry = {
  id: number;
  /** Gizli veya bilinmeyen numarada boş. */
  number: string;
  /** Rehberdeki ad. Kayıtlı değilse boş. */
  name: string;
  /** 'incoming' | 'outgoing' | 'missed' | 'rejected' | 'blocked' | 'other' */
  type: string;
  /** Aramanın başladığı an (epoch ms). */
  date: number;
  /** Görüşme süresi (saniye). */
  duration: number;
  /** Aramanın yapıldığı SIM yuvası (1, 2). Tek SIM'de veya bilinmiyorsa 0. */
  simSlot: number;
  /** Bu aramanın ses kaydı; yoksa 0. */
  recordingId: number;
};

export interface Spec extends TurboModule {
  query(options: CallLogQuery): Promise<ReadonlyArray<CallLogEntry>>;
  /** Aramaları telefonun geçmişinden kalıcı olarak siler. */
  remove(ids: ReadonlyArray<number>): Promise<void>;
  /** Cevapsız arama bildirimini kaldırır ve aramaları görüldü sayar. Varsayılan telefon uygulaması değilse etkisizdir. */
  markMissedAsRead(): void;
  /** Henüz görülmemiş cevapsız arama sayısı. Okunamıyorsa 0. */
  countNewMissed(): Promise<number>;

  readonly onCallLogChanged: CodegenTypes.EventEmitter<void>;
}

export default TurboModuleRegistry.getEnforcing<Spec>('CallLog');
