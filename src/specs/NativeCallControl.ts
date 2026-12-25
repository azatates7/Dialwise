import type { CodegenTypes, TurboModule } from 'react-native';
import { TurboModuleRegistry } from 'react-native';

/**
 * state: 'new' | 'ringing' | 'dialing' | 'connecting' | 'active' | 'holding'
 *      | 'disconnecting' | 'disconnected' | 'select_account' | 'other'
 * direction: 'incoming' | 'outgoing' | 'unknown'
 */
export type CallInfo = {
  id: string;
  number: string;
  /** Rehberdeki ad. Kayıtlı değilse boş. */
  name: string;
  state: string;
  direction: string;
  /** Görüşmenin bağlandığı an (epoch ms). Bağlanmadıysa 0. */
  connectTime: number;
  canHold: boolean;
  /** SMS gönderilerek reddedilebilir mi. */
  canText: boolean;
  /** Bekleyen aramayla birleştirilebilir mi. */
  canMerge: boolean;
  /** Birleştirilmiş görüşme; numarası boştur. */
  conference: boolean;
  /** İçinde olduğu birleştirilmiş görüşmenin id'si; yoksa boş. */
  parentId: string;
  /** Aramanın SIM yuvası (1, 2). Tek SIM'de veya bilinmiyorsa 0. */
  simSlot: number;
  /** SIM'in telefonda verilen adı; simSlot 0 ise boş. */
  simLabel: string;
  /** Birleştirilmiş görüşmedeki kişiyle özel konuşulabilir mi. */
  canSplit: boolean;
  /** Birleştirilmiş görüşmeden tek başına çıkarılabilir mi. */
  canDrop: boolean;
  /** Gönderilmek için onay bekleyen dahili numara; yoksa boş. */
  postDial: string;
};

/** Meşgul çıkan numaranın yeniden aranması. */
export type RedialInfo = {
  number: string;
  name: string;
  /** Yapılacak deneme (1'den başlar) ve toplam hak. */
  attempt: number;
  attempts: number;
  /** Aranacağı an (epoch ms). */
  dueAt: number;
};

/** route ve supportedRoutes: 'earpiece' | 'speaker' | 'bluetooth' | 'wired' */
export type AudioState = {
  muted: boolean;
  route: string;
  supportedRoutes: ReadonlyArray<string>;
};

export type PhoneAccount = {
  id: string;
  label: string;
};

export interface Spec extends TurboModule {
  /** accountId null ise sistemin varsayılan SIM'i kullanılır. */
  placeCall(number: string, accountId: string | null): Promise<void>;
  /** Operatörün sesli mesajını arar. Telefonda sesli mesaj numarası yoksa aramaz, false döner. */
  callVoicemail(accountId: string | null): Promise<boolean>;
  answer(callId: string): void;
  /** Süren görüşmeyi bitirip çalan aramayı cevaplar. */
  endAndAnswer(callId: string): void;
  reject(callId: string): void;
  /** Reddeder ve arayana SMS gönderir. SMS'i sistem gönderir, uygulamanın SMS izni yoktur. */
  rejectWithMessage(callId: string, message: string): void;
  hangup(callId: string): void;
  /** İkinci arama için uygulamanın tuş takımını açar; kilitliyse önce kilit açtırılır. Sistem süren görüşmeyi bekletir. */
  addCall(): void;
  /** Süren görüşmeyi bekleyenle birleştirir. */
  merge(callId: string): void;
  /** Kişiyi birleştirilmiş görüşmeden ayırır; diğerleri beklemeye alınır. */
  split(callId: string): void;
  /** Bekleyen dahili numarayı gönderir (send) veya vazgeçer. */
  continuePostDial(callId: string, send: boolean): void;
  /** Görüşme ekranına döner. */
  showInCall(): void;
  hold(callId: string, on: boolean): void;
  /** Çağrı 'select_account' durumundayken SIM seçimi. */
  selectPhoneAccount(callId: string, accountId: string): void;
  setMuted(muted: boolean): void;
  setAudioRoute(route: string): void;
  playDtmf(callId: string, digit: string): void;
  stopDtmf(callId: string): void;
  /** Tuş takımı dokunma sesi. Telefon sessiz veya titreşimdeyken çalmaz. */
  playKeyTone(digit: string): void;
  isEmergencyNumber(number: string): boolean;
  /** SIM ülkesine göre biçimlendirir; biçimlendirilemezse numarayı olduğu gibi döner. */
  formatNumber(number: string): string;
  getActiveCalls(): ReadonlyArray<CallInfo>;
  getAudioState(): AudioState;
  /** Bekleyen yeniden arama; yoksa null. */
  getRedial(): RedialInfo | null;
  redialNow(): void;
  cancelRedial(): void;
  /** Telefon kilitli mi (arama ekranı kilidin üstünde açılabilir). */
  isLocked(): boolean;
  getPhoneAccounts(): Promise<ReadonlyArray<PhoneAccount>>;

  readonly onCallAdded: CodegenTypes.EventEmitter<CallInfo>;
  readonly onCallStateChanged: CodegenTypes.EventEmitter<CallInfo>;
  readonly onCallRemoved: CodegenTypes.EventEmitter<string>;
  readonly onRedial: CodegenTypes.EventEmitter<RedialInfo>;
  readonly onAudioStateChanged: CodegenTypes.EventEmitter<AudioState>;
}

export default TurboModuleRegistry.getEnforcing<Spec>('CallControl');
