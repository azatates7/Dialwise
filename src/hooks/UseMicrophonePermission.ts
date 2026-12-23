import { useCallback } from 'react';
import { Alert } from 'react-native';
import { useI18n } from '../i18n';
import { hasMicrophonePermission, requestMicrophonePermission } from '../native/Permissions';

/**
 * Kayıt için mikrofon izni ister. Play, izinden önce neyin neden kaydedildiğinin açıkça
 * söylenmesini ve onay alınmasını istiyor. Pencereyi kapatmak onay sayılmaz.
 */
export function useMicrophonePermission(): () => Promise<boolean> {
  const { t } = useI18n();
  return useCallback(async () => {
    if (await hasMicrophonePermission()) {
      return true;
    }
    const agreed = await new Promise<boolean>(resolve => {
      Alert.alert(
        t('mic.title'),
        t('mic.body', { appName: t('app.name') }),
        [
          { text: t('common.cancel'), style: 'cancel', onPress: () => resolve(false) },
          { text: t('mic.agree'), onPress: () => resolve(true) },
        ],
        { cancelable: true, onDismiss: () => resolve(false) },
      );
    });
    return agreed && requestMicrophonePermission();
  }, [t]);
}
