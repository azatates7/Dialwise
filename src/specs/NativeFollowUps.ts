import type { TurboModule } from 'react-native';
import { TurboModuleRegistry } from 'react-native';

export type CallNote = {
  id: number;
  text: string;
  /** Yazıldığı an (epoch ms). */
  date: number;
};

export type CallbackReminder = {
  id: number;
  /** Hatırlatılacağı an (epoch ms). */
  date: number;
};

/** Arama notları ve kullanıcının kurduğu geri arama hatırlatmaları. */
export interface Spec extends TurboModule {
  /** remindAt 0 ise hatırlatma kurulmaz. Hatırlatma kurulup bildirimler kapalıysa false döner. */
  save(number: string, note: string, remindAt: number): Promise<boolean>;
  listNotes(numbers: ReadonlyArray<string>): Promise<ReadonlyArray<CallNote>>;
  deleteNote(id: number): Promise<void>;
  listReminders(numbers: ReadonlyArray<string>): Promise<ReadonlyArray<CallbackReminder>>;
  cancelReminder(id: number): Promise<void>;
  /** Sistemin saat seçicisi; seçilen saatin bir sonraki gelişi. Vazgeçilirse 0. */
  pickTime(): Promise<number>;
}

export default TurboModuleRegistry.getEnforcing<Spec>('FollowUps');
