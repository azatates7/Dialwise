import { useEffect, useState } from 'react';
import { CallControl } from '../native/CallControl';
import { CallLog } from '../native/CallLog';
import { Contacts } from '../native/Contacts';
import { FollowUps } from '../native/FollowUps';
import { getSettings } from '../store/settings';

export type CallerInfo = {
  photo: string;
  /** "Cep", "İş"… */
  label: string;
  /** Son görüşme; hiç konuşulmadıysa null. duration saniye. */
  lastCall: { date: number; duration: number } | null;
  /** Bu kişi için yazılan son not. Telefon kilitliyken yalnızca ayar açıksa dolar. */
  note: string;
};

const EMPTY: CallerInfo = { photo: '', label: '', lastCall: null, note: '' };
const tail = (number: string) => number.replace(/\D/g, '').slice(-10);

async function read(number: string): Promise<CallerInfo> {
  // Biri okunamazsa (izin yok gibi) diğerleri yine gösterilir.
  const id = await Contacts.findByNumber(number).catch(() => 0);
  const contact = id > 0 ? await Contacts.getById(id).catch(() => null) : null;
  const numbers = contact && contact.numbers.length > 0 ? contact.numbers.map(n => n.number) : [number];
  const showNote = getSettings().noteOnLockScreen || !CallControl.isLocked();
  const [calls, notes] = await Promise.all([
    CallLog.query({ numbers, limit: 20, offset: 0 }).catch(() => []),
    showNote ? FollowUps.listNotes(numbers).catch(() => []) : [],
  ]);
  const last = calls.find(c => c.duration > 0);
  return {
    photo: contact?.photo ?? '',
    label: contact?.numbers.find(n => tail(n.number) === tail(number))?.label ?? '',
    lastCall: last ? { date: last.date, duration: last.duration } : null,
    note: notes[0]?.text ?? '',
  };
}

/** Çalan aramanın rehber ve geçmiş bilgisi. Okunana kadar boştur; arama ekranı beklemez. */
export function useCallerInfo(number: string): CallerInfo {
  const [info, setInfo] = useState(EMPTY);
  useEffect(() => {
    if (!number) {
      return undefined;
    }
    let active = true;
    read(number)
      .then(next => active && setInfo(next))
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [number]);
  return info;
}
