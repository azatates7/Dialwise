import { useCallback } from 'react';
import { Alert } from 'react-native';
import { useI18n } from '../i18n';
import { Recordings } from '../native/Recordings';

/** Kayıt paylaşma ve onay isteyerek silme. */
export function useRecordingActions() {
  const { t } = useI18n();

  const share = useCallback(
    (ids: readonly number[]) => {
      Recordings.share(ids).catch(() => Alert.alert(t('records.shareFailed')));
    },
    [t],
  );

  const remove = useCallback(
    (ids: readonly number[], onDeleted?: () => void) => {
      const title = ids.length === 1 ? t('records.deleteOne') : t('records.deleteMany', { count: ids.length });
      Alert.alert(title, t('records.deleteDetail'), [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('records.delete'),
          style: 'destructive',
          onPress: () => {
            Recordings.remove(ids)
              .then(onDeleted)
              .catch(() => Alert.alert(t('records.deleteFailed')));
          },
        },
      ]);
    },
    [t],
  );

  return { share, remove };
}
