import type { Contact } from '../src/native/Contacts';
import {
  buildT9Index,
  isSavedNumber,
  nameToDigits,
  numberFromTelUrl,
  sanitizeNumber,
  searchT9,
} from '../src/screens/keypad/t9';

const contact = (id: number, name: string): Contact => ({ id, name, starred: false, photo: '' });
const index = buildT9Index(
  [contact(1, 'Ayşe Yılmaz'), contact(2, 'Çağrı Öztürk'), contact(3, 'İlker Şahin'), contact(4, 'Işık Güneş')],
  [
    { contactId: 1, number: '+90 555 000 00 01' },
    { contactId: 2, number: '0532 111 22 33' },
    { contactId: 3, number: '555 000 00 03' },
    { contactId: 4, number: '0212 444 55 66' },
    { contactId: 4, number: '0533 777 88 99' },
  ],
);
const names = (input: string) => searchT9(index, input).map(m => m.name);

describe('nameToDigits', () => {
  it('Türkçe harfler karşılıklarına çevrilir', () => {
    expect(nameToDigits('Çağrı Öztürk')).toBe('22474 698875');
    expect(nameToDigits('İlker')).toBe(nameToDigits('ILKER'));
    expect(nameToDigits('ılker')).toBe(nameToDigits('ilker'));
    expect(nameToDigits('şŞüÜöÖğĞ')).toBe('77886644');
  });
});

describe('searchT9', () => {
  it('ismin ve soyadın başından eşleşir, ortasından eşleşmez', () => {
    expect(names('2973')).toEqual(['Ayşe Yılmaz']);
    expect(names('945629')).toEqual(['Ayşe Yılmaz']);
    expect(names('45537')).toEqual(['İlker Şahin']);
    expect(names('973')).toEqual([]);
  });

  it('kelimeler arasına taşarak eşleşir', () => {
    expect(names('2973945')).toEqual(['Ayşe Yılmaz']);
  });

  it('numaranın farklı yazımlarını bulur', () => {
    expect(names('0555000')).toEqual(['Ayşe Yılmaz', 'İlker Şahin']);
    expect(names('+90555')).toEqual(['Ayşe Yılmaz']);
  });

  it('birden çok numarası olan kişi her numarasıyla gelir', () => {
    expect(searchT9(index, '4745').map(m => m.number)).toEqual(['0212 444 55 66', '0533 777 88 99']);
  });

  it('boş girişte ve servis kodlarında öneri yok', () => {
    expect(names('')).toEqual([]);
    expect(names('*2973#')).toEqual([]);
  });
});

it('kayıtlı numara ülke kodundan bağımsız tanınır', () => {
  expect(isSavedNumber(index, '05550000001')).toBe(true);
  expect(isSavedNumber(index, '+905321112233')).toBe(true);
  expect(isSavedNumber(index, '05550000009')).toBe(false);
});

it('yapıştırılan metin temizlenir', () => {
  expect(sanitizeNumber(' +90 (555) 000-00+01')).toBe('+905550000001');
  expect(sanitizeNumber('*100#')).toBe('*100#');
});

it('tel: bağlantısı', () => {
  expect(numberFromTelUrl('tel:%2B90555')).toBe('+90555');
  expect(numberFromTelUrl('tel:*100%23')).toBe('*100#');
  expect(numberFromTelUrl('tel:')).toBe('');
  expect(numberFromTelUrl('tel:%')).toBe('');
  expect(numberFromTelUrl('https://example.com')).toBeNull();
  expect(numberFromTelUrl(null)).toBeNull();
});

it('5000 kişide tuş başına arama akıcı', () => {
  const many = Array.from({ length: 5000 }, (_, i) => contact(i, `Kişi Numara ${i}`));
  const big = buildT9Index(
    many,
    many.map(c => ({ contactId: c.id, number: `0555${String(c.id).padStart(7, '0')}` })),
  );
  const start = Date.now();
  searchT9(big, '5474');
  expect(Date.now() - start).toBeLessThan(100);
});
