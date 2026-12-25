import type { NavigatorScreenParams } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

export type TabParamList = {
  Keypad: undefined;
  Recents: undefined;
  Contacts: undefined;
};

/** Ayarlar'ın alt sayfaları. */
export type SettingsSectionId =
  | 'calls'
  | 'blocking'
  | 'reminders'
  | 'recording'
  | 'contacts'
  | 'backup'
  | 'appearance'
  | 'language';

export type Prefill = Partial<Record<'name' | 'phone' | 'email' | 'company' | 'title' | 'note' | 'address', string>>;

export type RootStackParamList = {
  Tabs: NavigatorScreenParams<TabParamList> | undefined;
  CallDetail: { number: string; name: string };
  /** addNote: not yazma alanı açık gelir. */
  ContactDetail: { id: number; addNote?: boolean };
  /** id yoksa yeni kişi. prefill: başka bir ekrandan veya uygulamadan gelen, forma yazılan bilgiler. */
  ContactEdit: { id?: number; prefill?: Prefill };
  /** Bilgiler yeni kişiye mi, var olana mı eklenecek? */
  ContactAttach: Prefill;
  ContactQr: { id: number };
  Groups: undefined;
  Group: { title: string };
  /** Gruba eklenecek kişinin seçimi. */
  GroupPick: { title: string };
  /** Seçilen kişilerin grupları. */
  ContactGroups: { ids: number[] };
  Duplicates: undefined;
  FavoritePick: undefined;
  /** numbers verilirse yalnızca o numaraların kayıtları. */
  Records: { numbers?: string[]; title?: string } | undefined;
  Notes: undefined;
  /** Not yazılacak kişinin seçimi. */
  NotePick: undefined;
  Settings: undefined;
  SettingsSection: { section: SettingsSectionId };
  AutoRecordContacts: undefined;
  BlockedNumbers: undefined;
  RejectMessages: undefined;
  SpeedDial: undefined;
  /** Tuşa atanacak kişinin seçimi. */
  SpeedDialPick: { digit: string };
  Privacy: undefined;
};

export type CallDetailProps = NativeStackScreenProps<RootStackParamList, 'CallDetail'>;
export type ContactDetailProps = NativeStackScreenProps<RootStackParamList, 'ContactDetail'>;
export type FavoritePickProps = NativeStackScreenProps<RootStackParamList, 'FavoritePick'>;
export type NotePickProps = NativeStackScreenProps<RootStackParamList, 'NotePick'>;
export type SettingsSectionProps = NativeStackScreenProps<RootStackParamList, 'SettingsSection'>;
export type SpeedDialPickProps = NativeStackScreenProps<RootStackParamList, 'SpeedDialPick'>;
export type RecordsProps = NativeStackScreenProps<RootStackParamList, 'Records'>;
export type ContactEditProps = NativeStackScreenProps<RootStackParamList, 'ContactEdit'>;
export type ContactAttachProps = NativeStackScreenProps<RootStackParamList, 'ContactAttach'>;
export type ContactQrProps = NativeStackScreenProps<RootStackParamList, 'ContactQr'>;
export type GroupProps = NativeStackScreenProps<RootStackParamList, 'Group'>;
export type GroupPickProps = NativeStackScreenProps<RootStackParamList, 'GroupPick'>;
export type ContactGroupsProps = NativeStackScreenProps<RootStackParamList, 'ContactGroups'>;
