// Görüşme ekranının karar mantığı. React bağımlılığı yok: Jest'te doğrudan test edilir.
import type { TKey } from '../../i18n';
import type { AudioRoute, CallInfo } from '../../native/CallControl';

// Ekranda hangi çağrının öne çıkacağı. Küçük değer önce gelir.
const PRIORITY: Record<string, number> = {
  ringing: 0,
  select_account: 1,
  dialing: 2,
  connecting: 2,
  new: 2,
  active: 3,
  holding: 4,
  disconnecting: 5,
  disconnected: 6,
};

const priority = (call: CallInfo) => PRIORITY[call.state] ?? 4;

/** Birleştirilmiş görüşmenin katılımcıları ayrı çağrı sayılmaz. */
export function topCalls(calls: readonly CallInfo[]): CallInfo[] {
  return calls.filter(c => !calls.some(parent => parent.id === c.parentId));
}

/** Öne çıkan çağrı ve varsa arkada kalan diğer canlı çağrı. */
export function pickCalls(calls: readonly CallInfo[]): { primary?: CallInfo; other?: CallInfo } {
  const sorted = topCalls(calls).sort((a, b) => priority(a) - priority(b));
  return { primary: sorted[0], other: sorted.slice(1).find(c => !isEnding(c)) };
}

export function isEnding(call: CallInfo): boolean {
  return call.state === 'disconnecting' || call.state === 'disconnected';
}

/** "SIM 2 · İş hattı"; SIM'e ad verilmediyse yalnızca "SIM 2". */
export function simName({ simSlot, simLabel }: Pick<CallInfo, 'simSlot' | 'simLabel'>): string {
  const slot = `SIM ${simSlot}`;
  const label = simLabel.trim();
  return label === '' || label.replace(/\s/g, '').toUpperCase() === `SIM${simSlot}` ? slot : `${slot} · ${label}`;
}

/** Durum satırı metni. null ise süre sayacı gösterilir. */
export function statusKey(call: CallInfo): TKey | null {
  switch (call.state) {
    case 'ringing':
      return 'incall.incoming';
    case 'select_account':
      return 'incall.selectSim';
    case 'active':
      return null;
    case 'holding':
      return 'incall.onHold';
    case 'disconnecting':
      return 'incall.ending';
    case 'disconnected':
      return 'incall.ended';
    default:
      return 'incall.dialing';
  }
}

/** Görüşme sayacı: "03:12", bir saatten sonra "1:02:05". */
export function formatTimer(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const pad = (n: number) => String(n).padStart(2, '0');
  const h = Math.floor(s / 3600);
  const rest = `${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
  return h > 0 ? `${h}:${rest}` : rest;
}

/** Hoparlör veya Bluetooth kapatılınca dönülecek yol: kablolu kulaklık takılıysa o, değilse ahize. */
export function fallbackRoute(supported: readonly string[]): AudioRoute {
  return supported.includes('wired') ? 'wired' : 'earpiece';
}
