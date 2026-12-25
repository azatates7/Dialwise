import NativeFollowUps from '../specs/NativeFollowUps';
import type { CallbackReminder, CallNote, NoteWithPerson } from '../specs/NativeFollowUps';

export type { CallbackReminder, CallNote, NoteWithPerson };

const listeners = new Set<() => void>();
const changed = <T>(value: T): T => {
  listeners.forEach(l => l());
  return value;
};

export const FollowUps = {
  /** remindAt null ise yalnızca not kaydedilir. Bildirimler kapalı olduğu için hatırlatma gösterilemeyecekse false. */
  save: (number: string, note: string, remindAt: number | null) =>
    NativeFollowUps.save(number, note, remindAt ?? 0).then(changed),
  listNotes: async (numbers: string[]): Promise<CallNote[]> => [...(await NativeFollowUps.listNotes(numbers))],
  listAllNotes: async (): Promise<NoteWithPerson[]> => [...(await NativeFollowUps.listAllNotes())],
  deleteNote: (id: number) => NativeFollowUps.deleteNote(id).then(changed),
  listReminders: async (numbers: string[]): Promise<CallbackReminder[]> => [
    ...(await NativeFollowUps.listReminders(numbers)),
  ],
  cancelReminder: (id: number) => NativeFollowUps.cancelReminder(id).then(changed),
  /** Vazgeçilirse null. */
  pickTime: async (): Promise<number | null> => (await NativeFollowUps.pickTime()) || null,
  onChanged: (handler: () => void) => {
    listeners.add(handler);
    return { remove: () => listeners.delete(handler) };
  },
};
