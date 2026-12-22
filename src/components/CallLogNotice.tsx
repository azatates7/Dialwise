import React from 'react';
import type { CallLogStatus } from '../hooks/UseCallLog';
import { useI18n } from '../i18n';
import { Notice } from './Notice';

type Props = { status: CallLogStatus; emptyText: string; onAllow: () => void; onRetry: () => void };

/** Arama listesi boşken gösterilen durum: izin yok, hata veya kayıt yok. Yüklenirken boş kalır. */
export function CallLogNotice({ status, emptyText, onAllow, onRetry }: Props) {
  const { t } = useI18n();
  switch (status) {
    case 'loading':
      return null;
    case 'denied':
      return <Notice text={t('recents.permission')} action={t('recents.allow')} onAction={onAllow} />;
    case 'error':
      return <Notice text={t('recents.error')} action={t('common.retry')} onAction={onRetry} />;
    default:
      return <Notice text={emptyText} />;
  }
}
