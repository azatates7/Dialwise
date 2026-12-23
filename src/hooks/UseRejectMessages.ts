import { useMemo } from 'react';
import { useI18n } from '../i18n';
import { useSettings } from '../store/settings';

/** Mesajla reddetme metinleri: kullanıcının listesi, değiştirmediyse seçili dildeki hazır mesajlar. */
export function useRejectMessages(): string[] {
  const { t } = useI18n();
  const { rejectMessages } = useSettings();
  return useMemo(
    () => rejectMessages ?? [t('reject.default1'), t('reject.default2'), t('reject.default3'), t('reject.default4')],
    [rejectMessages, t],
  );
}
