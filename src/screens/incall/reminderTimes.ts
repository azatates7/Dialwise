// Arama sonu ekranındaki hazır hatırlatma saatleri. React bağımlılığı yok: Jest'te doğrudan test edilir.
import type { TKey } from '../../i18n';

const EVENING_HOUR = 19;
const MORNING_HOUR = 9;
const HOUR_MS = 3600_000;

export type ReminderOption = { label: TKey; at: number };

/** "Bu akşam" yalnızca saat 19.00'a bir saatten fazla varken sunulur. */
export function reminderOptions(now: Date): ReminderOption[] {
  const atHour = (hour: number, addDays: number) =>
    new Date(now.getFullYear(), now.getMonth(), now.getDate() + addDays, hour).getTime();
  const evening = atHour(EVENING_HOUR, 0);
  return [
    { label: 'followUp.hour', at: now.getTime() + HOUR_MS },
    ...(evening - now.getTime() > HOUR_MS ? [{ label: 'followUp.evening' as const, at: evening }] : []),
    { label: 'followUp.morning', at: atHour(MORNING_HOUR, 1) },
  ];
}
