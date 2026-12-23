import NativeCallControl from '../specs/NativeCallControl';
import type { AudioState, CallInfo, CallSummary, PhoneAccount, RedialInfo } from '../specs/NativeCallControl';

export type { AudioState, CallInfo, CallSummary, PhoneAccount, RedialInfo };

export type AudioRoute = 'earpiece' | 'speaker' | 'bluetooth' | 'wired';

export const CallControl = {
  placeCall: (number: string, accountId: string | null = null) => NativeCallControl.placeCall(number, accountId),
  answer: (callId: string) => NativeCallControl.answer(callId),
  reject: (callId: string) => NativeCallControl.reject(callId),
  endAndAnswer: (callId: string) => NativeCallControl.endAndAnswer(callId),
  rejectWithMessage: (callId: string, message: string) => NativeCallControl.rejectWithMessage(callId, message),
  hangup: (callId: string) => NativeCallControl.hangup(callId),
  addCall: () => NativeCallControl.addCall(),
  merge: (callId: string) => NativeCallControl.merge(callId),
  showInCall: () => NativeCallControl.showInCall(),
  hold: (callId: string, on: boolean) => NativeCallControl.hold(callId, on),
  selectPhoneAccount: (callId: string, accountId: string) => NativeCallControl.selectPhoneAccount(callId, accountId),
  setMuted: (muted: boolean) => NativeCallControl.setMuted(muted),
  setAudioRoute: (route: AudioRoute) => NativeCallControl.setAudioRoute(route),
  playDtmf: (callId: string, digit: string) => NativeCallControl.playDtmf(callId, digit),
  stopDtmf: (callId: string) => NativeCallControl.stopDtmf(callId),
  playKeyTone: (digit: string) => NativeCallControl.playKeyTone(digit),
  isEmergencyNumber: (number: string) => NativeCallControl.isEmergencyNumber(number),
  getActiveCalls: (): CallInfo[] => [...NativeCallControl.getActiveCalls()],
  getAudioState: (): AudioState => NativeCallControl.getAudioState(),
  getCallSummary: (): CallSummary | null => NativeCallControl.getCallSummary(),
  closeCallSummary: () => NativeCallControl.closeCallSummary(),
  getRedial: (): RedialInfo | null => NativeCallControl.getRedial(),
  redialNow: () => NativeCallControl.redialNow(),
  cancelRedial: () => NativeCallControl.cancelRedial(),
  isLocked: () => NativeCallControl.isLocked(),
  getPhoneAccounts: async (): Promise<PhoneAccount[]> => [...(await NativeCallControl.getPhoneAccounts())],

  onCallAdded: (handler: (call: CallInfo) => void) => NativeCallControl.onCallAdded(handler),
  onCallStateChanged: (handler: (call: CallInfo) => void) => NativeCallControl.onCallStateChanged(handler),
  onCallRemoved: (handler: (callId: string) => void) => NativeCallControl.onCallRemoved(handler),
  onCallSummary: (handler: (summary: CallSummary) => void) => NativeCallControl.onCallSummary(handler),
  onRedial: (handler: (redial: RedialInfo) => void) => NativeCallControl.onRedial(handler),
  onAudioStateChanged: (handler: (audio: AudioState) => void) => NativeCallControl.onAudioStateChanged(handler),
};

// Listeler kaydırılırken aynı numaralar tekrar tekrar biçimlendirilmesin.
const formatted = new Map<string, string>();

/** Numarayı SIM ülkesine göre gösterim için biçimlendirir. Arama yaparken ham numara kullanılır. */
export function formatPhone(number: string): string {
  if (!number) {
    return '';
  }
  let result = formatted.get(number);
  if (result === undefined) {
    if (formatted.size >= 1000) {
      formatted.clear();
    }
    result = NativeCallControl.formatNumber(number);
    formatted.set(number, result);
  }
  return result;
}
