import type { NavigatorScreenParams } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

export type TabParamList = {
  Keypad: undefined;
  Recents: undefined;
  Contacts: undefined;
};

export type RootStackParamList = {
  Tabs: NavigatorScreenParams<TabParamList> | undefined;
  CallDetail: { number: string; name: string };
  ContactDetail: { id: number };
  /** numbers verilirse yalnızca o numaraların kayıtları. */
  Records: { numbers?: string[]; title?: string } | undefined;
  Settings: undefined;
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
export type SpeedDialPickProps = NativeStackScreenProps<RootStackParamList, 'SpeedDialPick'>;
export type RecordsProps = NativeStackScreenProps<RootStackParamList, 'Records'>;
