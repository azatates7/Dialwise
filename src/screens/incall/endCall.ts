import { CallControl } from '../../native/CallControl';

/** Son kapatılan çağrı. */
let lastEnded = { id: '', at: 0 };
/** Çift dokunma sayılan süre. */
const DOUBLE_TAP_MS = 800;

/** Çağrıyı bitirir. Kapananın yerine başka çağrı gelir; çift dokunmanın ikincisi onu da bitirmesin. */
export function endCall(id: string) {
  const now = Date.now();
  const elapsed = now - lastEnded.at;
  if (id !== lastEnded.id && elapsed >= 0 && elapsed < DOUBLE_TAP_MS) {
    return;
  }
  lastEnded = { id, at: now };
  CallControl.hangup(id);
}
