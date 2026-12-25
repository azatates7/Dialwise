import { useCallback } from 'react';
import { pickReminder } from '../components/SimPicker';
import { dayHeader, formatTime, useI18n } from '../i18n';
import { FollowUps } from '../native/FollowUps';
import { Toast } from '../native/Toast';
import { reminderOptions } from '../screens/recents/reminderTimes';

/** Cevapsız kalan arama için saat seçtirip geri arama hatırlatması kurar. */
export function useCallbackReminder() {
  const { t, lang } = useI18n();
  return useCallback(
    async (number: string) => {
      try {
        const picked = await pickReminder(
          reminderOptions(new Date()).map(o => ({ id: String(o.at), label: t(o.label) })),
        );
        const at = picked === 'other' ? await FollowUps.pickTime() : Number(picked);
        if (!at) {
          return;
        }
        const visible = await FollowUps.save(number, '', at);
        const date = new Date(at);
        const now = new Date();
        const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
        const day =
          date.toDateString() === tomorrow.toDateString()
            ? t('common.tomorrow')
            : dayHeader(date, now, lang, { today: t('common.today'), yesterday: t('common.yesterday') });
        Toast.show(
          visible ? t('followUp.set', { when: `${day} ${formatTime(date, lang)}` }) : t('followUp.notificationsOff'),
          Toast.LONG,
        );
      } catch {
        Toast.show(t('followUp.failed'), Toast.LONG);
      }
    },
    [t, lang],
  );
}
