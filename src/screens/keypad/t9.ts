// T9 eşleştirme. React bağımlılığı yok: Jest'te doğrudan test edilir.
import { foldTurkish } from '../../i18n/format';
import type { Contact, ContactPhone } from '../../native/Contacts';

const KEY_LETTERS: Record<string, string> = {
  '2': 'ABC',
  '3': 'DEF',
  '4': 'GHI',
  '5': 'JKL',
  '6': 'MNO',
  '7': 'PQRS',
  '8': 'TUV',
  '9': 'WXYZ',
};

export const KEYS: { digit: string; letters: string }[] = [...'123456789*0#'].map(digit => ({
  digit,
  letters: { '0': '+', '*': ',', '#': ';' }[digit] ?? KEY_LETTERS[digit] ?? '',
}));

const LETTER_TO_DIGIT = new Map(
  Object.entries(KEY_LETTERS).flatMap(([digit, letters]) => [...letters].map(l => [l, digit] as const)),
);

/** İsmin tuş karşılığı; kelime araları boşluk olarak kalır. "Işık Öz" → "4745 69" */
export function nameToDigits(name: string): string {
  return [...foldTurkish(name).toUpperCase()]
    .map(ch => LETTER_TO_DIGIT.get(ch) ?? (/\d/.test(ch) ? ch : ' '))
    .join('')
    .trim()
    .replace(/ +/g, ' ');
}

export const digitsOf = (number: string) => number.replace(/\D/g, '');

export type T9Entry = { contactId: number; name: string; number: string; nameStarts: string[]; digits: string };
export type T9Match = Pick<T9Entry, 'contactId' | 'name' | 'number'>;

/** Her tuşa basışta yeniden hesaplanmaması için isimler önceden tuşlara çevrilir. Kişi sırası korunur. */
export function buildT9Index(contacts: readonly Contact[], phones: readonly ContactPhone[]): T9Entry[] {
  const byContact = new Map<number, string[]>();
  for (const p of phones) {
    const list = byContact.get(p.contactId);
    if (list) {
      list.push(p.number);
    } else {
      byContact.set(p.contactId, [p.number]);
    }
  }
  return contacts.flatMap(c => {
    const words = nameToDigits(c.name).split(' ');
    // Arama herhangi bir kelimenin başından başlayıp sonraki kelimelere taşabilir.
    const nameStarts = words.map((_, i) => words.slice(i).join('')).filter(Boolean);
    return (byContact.get(c.id) ?? []).map(number => ({
      contactId: c.id,
      name: c.name,
      number,
      nameStarts,
      digits: digitsOf(number),
    }));
  });
}

function numberMatches(digits: string, typed: string): boolean {
  // "0555…" yazıldığında "+90 555…" veya "555…" olarak kayıtlı numara da bulunur.
  return digits.includes(typed) || (typed.length > 3 && typed.startsWith('0') && digits.includes(typed.slice(1)));
}

/** Önce ismi, sonra numarası eşleşenler. */
export function searchT9(index: readonly T9Entry[], input: string, limit = 20): T9Match[] {
  const typed = digitsOf(input);
  if (!typed || /[*#]/.test(input)) {
    return [];
  }
  const byName: T9Entry[] = [];
  const byNumber: T9Entry[] = [];
  for (const entry of index) {
    if (!input.startsWith('+') && entry.nameStarts.some(s => s.startsWith(typed))) {
      byName.push(entry);
    } else if (numberMatches(entry.digits, typed)) {
      byNumber.push(entry);
    }
  }
  return [...byName, ...byNumber].slice(0, limit).map(({ contactId, name, number }) => ({ contactId, name, number }));
}

/** Numara rehberde var mı? Ülke kodu farkları için son 10 hane karşılaştırılır. */
export function isSavedNumber(index: readonly T9Entry[], number: string): boolean {
  const tail = (d: string) => d.slice(-10);
  const typed = tail(digitsOf(number));
  return typed !== '' && index.some(e => tail(e.digits) === typed);
}

/** Yapıştırılan veya tel: bağlantısından gelen metinden aranabilir karakterleri alır. */
export function sanitizeNumber(text: string): string {
  return text.replace(/[^\d*#+,;]/g, '').replace(/(?!^)\+/g, '');
}

/** tel: adresindeki numara. tel: değilse null. */
export function numberFromTelUrl(url: string | null | undefined): string | null {
  if (!url || !/^tel:/i.test(url)) {
    return null;
  }
  const raw = url.slice(4);
  try {
    return sanitizeNumber(decodeURIComponent(raw));
  } catch {
    return sanitizeNumber(raw);
  }
}
