import { Linking, PermissionsAndroid } from 'react-native';
import { pickSim } from '../components/SimPicker';
import { getSettings } from '../store/settings';
import { CallControl } from './CallControl';

type Choice = { cancelled: boolean; accountId: string | null };

async function chooseAccount(number: string): Promise<Choice> {
  // Acil aramada araya hiçbir soru girmez; SIM'i sistem seçer.
  if (CallControl.isEmergencyNumber(number)) {
    return { cancelled: false, accountId: null };
  }
  return chooseSim();
}

/** Hangi SIM ile aranacağı: tek SIM varsa sorulmaz, çift SIM'de ayar veya kullanıcının seçimi. */
async function chooseSim(): Promise<Choice> {
  const accounts = await CallControl.getPhoneAccounts().catch(() => []);
  // Tek SIM açıkça iletilir; yoksa sistem internet araması hesapları yüzünden hangisi olduğunu sorabilir.
  if (accounts.length < 2) {
    return { cancelled: false, accountId: accounts[0]?.id ?? null };
  }
  const { defaultSim } = getSettings();
  if (accounts.some(a => a.id === defaultSim)) {
    return { cancelled: false, accountId: defaultSim };
  }
  const accountId = await pickSim(accounts);
  return { cancelled: accountId === null, accountId };
}

async function requireCallPermission(): Promise<void> {
  const result = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.CALL_PHONE);
  if (result !== PermissionsAndroid.RESULTS.GRANTED) {
    throw new Error('CALL_PHONE permission was not granted');
  }
}

/** Sesli mesajı arar. Seçilen SIM'de sesli mesaj numarası yoksa aramaz, false döner. */
export async function startVoicemail(): Promise<boolean> {
  await requireCallPermission();
  const { cancelled, accountId } = await chooseSim();
  return cancelled || CallControl.callVoicemail(accountId);
}

/** Aramayı başlatır. Arama izni yoksa önce ister; reddedilirse hata verir. SIM seçiminden vazgeçilirse aramaz. */
export async function startCall(number: string): Promise<void> {
  await requireCallPermission();
  const { cancelled, accountId } = await chooseAccount(number);
  if (!cancelled) {
    await CallControl.placeCall(number, accountId);
  }
}

/** Sistemin mesaj uygulamasını bu numara veya numaralarla açar. */
export async function openMessage(...numbers: string[]): Promise<void> {
  await Linking.openURL(`sms:${numbers.map(encodeURIComponent).join(';')}`);
}
