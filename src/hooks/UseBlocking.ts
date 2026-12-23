import { useCallback, useMemo } from 'react';
import { Alert } from 'react-native';
import { TKey, useI18n } from '../i18n';
import { BlockedNumbers } from '../native/BlockedNumbers';
import { formatPhone } from '../native/CallControl';
import { DialerRole } from '../native/DialerRole';
import { refreshBlockedNumbers } from '../store/blockedNumbers';

/** Engelleme işlemleri; sonuçtan sonra ortak liste yenilenir, hata kullanıcıya gösterilir. */
export function useBlocking() {
  const { t } = useI18n();

  const fail = useCallback(
    (e: unknown) => {
      const code = (e as { code?: string })?.code;
      if (code === 'E_NOT_DEFAULT') {
        Alert.alert(t('blocked.notDefault'), undefined, [
          { text: t('common.cancel'), style: 'cancel' },
          {
            text: t('onboarding.action'),
            onPress: () => {
              DialerRole.request()
                .then(refreshBlockedNumbers)
                .catch(() => undefined);
            },
          },
        ]);
        return;
      }
      const message: TKey = code === 'E_EMERGENCY' ? 'blocked.emergency' : 'blocked.failed';
      Alert.alert(t(message));
    },
    [t],
  );

  /** Onay sormadan engeller. Numara listeye eklendiyse true döner. */
  const add = useCallback(
    async (number: string): Promise<boolean> => {
      try {
        const added = await BlockedNumbers.block(number);
        if (!added) {
          Alert.alert(t('blocked.already'));
        }
        await refreshBlockedNumbers();
        return added;
      } catch (e) {
        fail(e);
        return false;
      }
    },
    [t, fail],
  );

  const unblock = useCallback(
    async (number: string): Promise<void> => {
      try {
        await BlockedNumbers.unblock(number);
        await refreshBlockedNumbers();
      } catch (e) {
        fail(e);
      }
    },
    [fail],
  );

  /** Arama simgesinin yanında olduğu için yanlış dokunmaya karşı onay ister. */
  const block = useCallback(
    (number: string, name: string) => {
      const shown = formatPhone(number);
      Alert.alert(t('blocked.confirm', { who: name || shown }), t('blocked.confirmDetail', { number: shown }), [
        { text: t('common.cancel'), style: 'cancel' },
        { text: t('blocked.block'), style: 'destructive', onPress: () => add(number) },
      ]);
    },
    [t, add],
  );

  /** Silinen numara listeden kaybolur ve geri bulunması zor olabilir; onay ister. */
  const confirmUnblock = useCallback(
    (number: string) =>
      Alert.alert(t('blocked.unblockConfirm', { number: formatPhone(number) }), t('blocked.unblockDetail'), [
        { text: t('common.cancel'), style: 'cancel' },
        { text: t('blocked.remove'), style: 'destructive', onPress: () => unblock(number) },
      ]),
    [t, unblock],
  );

  return useMemo(() => ({ add, block, unblock, confirmUnblock }), [add, block, unblock, confirmUnblock]);
}
