import { useCallback } from 'react';
import { Alert } from 'react-native';
import { useI18n } from '../i18n';
import { FollowUps } from '../native/FollowUps';
import { Toast } from '../native/Toast';

/** Onay isteyerek not siler. */
export function useNoteDeletion() {
  const { t } = useI18n();
  return useCallback(
    (id: number) => {
      const remove = () => {
        FollowUps.deleteNote(id).catch(() => Toast.show(t('followUp.failed'), Toast.SHORT));
      };
      Alert.alert(t('followUp.deleteConfirm'), t('records.deleteDetail'), [
        { text: t('common.cancel'), style: 'cancel' },
        { text: t('records.delete'), style: 'destructive', onPress: remove },
      ]);
    },
    [t],
  );
}
