import NativeDevice from '../specs/NativeDevice';
import type { AudioRoute, AudioState, CallControl as Shared, CallInfo, PhoneAccount, RedialInfo } from './CallControl';
import { formatNumber } from './phoneFormat';

export type { AudioRoute, AudioState, CallInfo, PhoneAccount, RedialInfo };

const nothing = () => undefined;
const never = () => ({ remove: nothing });

/** iPhone görüşmeyi uygulamaya açmaz: tuş sesi dışındakiler boştur ve onları kullanan ekranlar gösterilmez. */
export const CallControl: typeof Shared = {
  playKeyTone: digit => NativeDevice.playKeyTone(digit),
  placeCall: async () => undefined,
  callVoicemail: async () => false,
  answer: nothing,
  reject: nothing,
  endAndAnswer: nothing,
  rejectWithMessage: nothing,
  hangup: nothing,
  addCall: nothing,
  merge: nothing,
  split: nothing,
  continuePostDial: nothing,
  showInCall: nothing,
  hold: nothing,
  selectPhoneAccount: nothing,
  setMuted: nothing,
  setAudioRoute: nothing,
  playDtmf: nothing,
  stopDtmf: nothing,
  isEmergencyNumber: () => false,
  getActiveCalls: () => [],
  getAudioState: () => ({ muted: false, route: 'earpiece', supportedRoutes: [] }),
  getRedial: () => null,
  redialNow: nothing,
  cancelRedial: nothing,
  isLocked: () => false,
  getPhoneAccounts: async () => [],
  onCallAdded: never,
  onCallStateChanged: never,
  onCallRemoved: never,
  onRedial: never,
  onAudioStateChanged: never,
};

export const formatPhone = formatNumber;
