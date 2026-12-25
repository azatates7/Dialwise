// QR koddaki kişi kartı. React bağımlılığı yok: Jest'te doğrudan test edilir.
import type { ContactCard } from '../../native/ContactEditor';
import { encodeQr, Matrix } from '../../utils/qr';

const escape = (value: string) => value.replace(/([\\;,])/g, '\\$1').replace(/\r?\n/g, '\\n');

/** Kamera uygulamalarının kişi olarak tanıdığı kısa vCard 3.0. */
export function qrText({ name, phones, emails }: Pick<ContactCard, 'name' | 'phones' | 'emails'>, maxPhones = 5) {
  return [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `N:;${escape(name)};;;`,
    `FN:${escape(name)}`,
    ...phones.slice(0, maxPhones).map(p => `TEL:${p.value.replace(/[^\d+*#]/g, '')}`),
    ...emails.slice(0, 1).map(e => `EMAIL:${escape(e.value)}`),
    'END:VCARD',
  ].join('\r\n');
}

/** Sığmazsa yalnızca ad ve ilk numara; o da sığmazsa null. */
export const contactQr = (card: ContactCard): Matrix | null =>
  encodeQr(qrText(card)) ?? encodeQr(qrText({ ...card, emails: [] }, 1));

/** Yan yana koyu kareler tek parça çizilir: [başlangıç, uzunluk]. */
export function runs(row: readonly boolean[]): [number, number][] {
  const found: [number, number][] = [];
  row.forEach((on, x) => {
    const last = found[found.length - 1];
    if (on && last && last[0] + last[1] === x) {
      last[1]++;
    } else if (on) {
      found.push([x, 1]);
    }
  });
  return found;
}
