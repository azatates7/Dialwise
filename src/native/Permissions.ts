import { Linking, PermissionsAndroid, Permission, Platform } from 'react-native';

/**
 * Telefon uygulaması için gereken çalışma zamanı izinleri.
 * Mikrofon (RECORD_AUDIO) burada istenmez: kayıt ilk kez açıldığında istenir (useMicrophonePermission).
 */
export async function requestCallPermissions(): Promise<boolean> {
  const permissions: Permission[] = [
    PermissionsAndroid.PERMISSIONS.CALL_PHONE,
    PermissionsAndroid.PERMISSIONS.READ_PHONE_STATE,
    PermissionsAndroid.PERMISSIONS.READ_CALL_LOG,
    PermissionsAndroid.PERMISSIONS.READ_CONTACTS,
    PermissionsAndroid.PERMISSIONS.WRITE_CONTACTS,
  ];
  if (Platform.OS === 'android' && Platform.Version >= 33) {
    permissions.push(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
  }
  const result = await PermissionsAndroid.requestMultiple(permissions);
  return Object.values(result).every(r => r === PermissionsAndroid.RESULTS.GRANTED);
}

export function hasCallLogPermission(): Promise<boolean> {
  return PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.READ_CALL_LOG);
}

export function hasContactsPermission(): Promise<boolean> {
  return PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.READ_CONTACTS);
}

/** İzinleri ister. İlki asıl gereken izindir; sistem onu artık sormuyorsa uygulama ayarlarını açar. */
async function requestOrOpenSettings(permissions: Permission[]): Promise<void> {
  const result = await PermissionsAndroid.requestMultiple(permissions);
  if (result[permissions[0]] === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) {
    await Linking.openSettings();
  }
}

/** Arama geçmişi ve satırlardaki adlar için rehber izni. */
export function requestCallLogPermission(): Promise<void> {
  const { READ_CALL_LOG, READ_CONTACTS } = PermissionsAndroid.PERMISSIONS;
  return requestOrOpenSettings([READ_CALL_LOG, READ_CONTACTS]);
}

/** Geçmişten arama silmek için. Okuma izniyle aynı grupta olduğu için sistem genellikle sormadan verir. */
export function requestCallLogEditPermission(): Promise<void> {
  return requestOrOpenSettings([PermissionsAndroid.PERMISSIONS.WRITE_CALL_LOG]);
}

export function requestContactsPermission(): Promise<void> {
  return requestOrOpenSettings([PermissionsAndroid.PERMISSIONS.READ_CONTACTS]);
}

/** Rehberi değiştirmek için. İlk açılışta diğer izinlerle istenir; o zaman verilmediyse burada sorulur. Okuma izniyle aynı grupta olduğu için sistem genellikle sormadan verir. */
export async function requestContactsEditPermission(): Promise<boolean> {
  const { WRITE_CONTACTS } = PermissionsAndroid.PERMISSIONS;
  if (await PermissionsAndroid.check(WRITE_CONTACTS)) {
    return true;
  }
  await requestOrOpenSettings([WRITE_CONTACTS]);
  return PermissionsAndroid.check(WRITE_CONTACTS);
}

export function hasMicrophonePermission(): Promise<boolean> {
  return PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO);
}

/** Doğrudan çağrılmaz: önce açıklama gösteren useMicrophonePermission kullanılır. */
export async function requestMicrophonePermission(): Promise<boolean> {
  await requestOrOpenSettings([PermissionsAndroid.PERMISSIONS.RECORD_AUDIO]);
  return hasMicrophonePermission();
}
