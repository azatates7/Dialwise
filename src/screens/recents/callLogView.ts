// Arama geçmişinin gösterim mantığı. React bağımlılığı yok: Jest'te doğrudan test edilir.
import type { IconName } from '../../components/Icon';
import type { TKey } from '../../i18n';
import { dayHeader, foldTurkish, Lang } from '../../i18n/format';
import type { CallLogEntry } from '../../native/CallLog';

export type DaySection<T> = { title: string; data: T[] };

/** Yeniden eskiye sıralı aramaları veya kayıtları güne göre böler. */
export function groupByDay<T extends Pick<CallLogEntry, 'date'>>(
  entries: readonly T[],
  now: Date,
  lang: Lang,
  labels: { today: string; yesterday: string },
): DaySection<T>[] {
  const sections: DaySection<T>[] = [];
  for (const entry of entries) {
    const title = dayHeader(new Date(entry.date), now, lang, labels);
    const last = sections[sections.length - 1];
    if (last?.title === title) {
      last.data.push(entry);
    } else {
      sections.push({ title, data: [entry] });
    }
  }
  return sections;
}

const TYPES: Record<string, { icon: IconName; label: TKey }> = {
  incoming: { icon: 'ic_call_received', label: 'call.type.incoming' },
  outgoing: { icon: 'ic_call_made', label: 'call.type.outgoing' },
  missed: { icon: 'ic_call_missed', label: 'call.type.missed' },
  rejected: { icon: 'ic_block', label: 'call.type.rejected' },
  blocked: { icon: 'ic_block', label: 'call.type.blocked' },
};

export function typeInfo(type: string): { icon: IconName; label: TKey } {
  return TYPES[type] ?? { icon: 'ic_call', label: 'call.type.other' };
}

/** Yüklenmiş arama veya kayıtlarda isim veya numara arar; büyük/küçük harf ve Türkçe karakter farkı gözetilmez. */
export function searchCalls<T extends Pick<CallLogEntry, 'name' | 'number'>>(
  entries: readonly T[],
  query: string,
): readonly T[] {
  const normalize = (s: string) => foldTurkish(s).toLowerCase();
  const text = normalize(query.trim());
  if (!text) {
    return entries;
  }
  const digits = /^[\d\s()+-]+$/.test(text) ? text.replace(/\D/g, '') : '';
  return entries.filter(
    e => normalize(e.name).includes(text) || (digits !== '' && e.number.replace(/\D/g, '').includes(digits)),
  );
}
