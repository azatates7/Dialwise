import { useCallback } from 'react';
import { Alert } from 'react-native';
import { useI18n } from '../i18n';
import { CallLog } from '../native/CallLog';
import { requestCallLogEditPermission } from '../native/Permissions';

/** Onay isteyerek aramaları telefonun geçmişinden siler. Ses kayıtlarına dokunmaz. */
export function useCallDeletion() {
  const { t } = useI18n();
  return useCallback(
    (ids: readonly number[], onDeleted: () => void) => {
      const remove = async () => {
        try {
          await requestCallLogEditPermission();
          await CallLog.remove(ids);
          onDeleted();
        } catch {
          Alert.alert(t('recents.deleteFailed'));
        }
      };
      Alert.alert(
        ids.length === 1 ? t('recents.deleteOne') : t('recents.deleteMany', { count: ids.length }),
        t('recents.deleteDetail'),
        [
          { text: t('common.cancel'), style: 'cancel' },
          { text: t('records.delete'), style: 'destructive', onPress: remove },
        ],
      );
    },
    [t],
  );
}
