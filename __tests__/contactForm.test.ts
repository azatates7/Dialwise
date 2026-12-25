import { parseContactLink } from '../src/app/contactLinks';
import type { ContactCard } from '../src/native/ContactEditor';
import {
  birthdayToInput,
  emptyRow,
  parseBirthday,
  removeRow,
  toForm,
  toSave,
} from '../src/screens/contactEdit/contactForm';
import { findDuplicates } from '../src/screens/contacts/duplicates';
import { qrText, runs } from '../src/screens/contactDetail/contactQr';

const field = (id: number, value: string, readOnly = false) => ({
  ids: readOnly ? [] : [id],
  value,
  type: 2,
  label: 'Cep',
  readOnly,
});
const card: ContactCard = {
  id: 7,
  name: 'Ayşe Yılmaz',
  photo: '',
  starred: false,
  phones: [field(1, '0532 111 22 33'), field(0, '+905550000000', true)],
  emails: [field(2, 'ayse@ornek.com')],
  addresses: [],
  websites: [],
  company: 'Örnek AŞ',
  title: '',
  birthday: '1990-05-12',
  note: 'Not',
  groups: [],
  ringtone: '',
  accounts: [''],
  links: [],
};
const account = { type: '', name: '' };

describe('Doğum günü', () => {
  it('dile göre yazılır ve okunur, yıl isteğe bağlıdır', () => {
    expect(birthdayToInput('1990-05-12', 'tr')).toBe('12.05.1990');
    expect(birthdayToInput('--05-12', 'en')).toBe('05/12');
    expect(parseBirthday('12.5.1990', 'tr')).toBe('1990-05-12');
    expect(parseBirthday('05/12/1990', 'en')).toBe('1990-05-12');
    expect(parseBirthday('29.02', 'tr')).toBe('--02-29');
    expect(parseBirthday(' ', 'tr')).toBe('');
  });
  it.each(['31.02.2000', '29.02.2001', '12', '12.13.1990', '12.05.90', 'yarın'])('geçersiz: %s', text => {
    expect(parseBirthday(text, 'tr')).toBeNull();
  });
});

describe('Kişi formu', () => {
  it('değişmeyen kişi aynen kaydedilir; başka uygulamanın satırı forma girmez', () => {
    const saved = toSave(toForm(card, {}, 'tr'), 7, account, 'tr');
    expect(saved).toMatchObject({
      id: 7,
      name: 'Ayşe Yılmaz',
      phones: [{ ids: [1], value: '0532 111 22 33' }],
      birthday: '1990-05-12',
      removed: [],
      photo: '',
    });
  });
  it('kaldırılan veya boşaltılan satır silinir, yeni satır eklenir', () => {
    let form = toForm(card, {}, 'tr');
    form = removeRow(form, 'emails', form.emails[0]);
    form.phones = [{ ...form.phones[0], value: ' ' }, emptyRow('phones', '0212 000 00 00')];
    expect(toSave(form, 7, account, 'tr')).toMatchObject({
      emails: [],
      phones: [{ ids: [], value: '0212 000 00 00' }],
      removed: [2, 1],
    });
  });
  it('var olan kişiye numara eklenir, aynı numara iki kez eklenmez', () => {
    expect(toForm(card, { phone: '0216 1' }, 'tr').phones.map(p => p.value)).toEqual(['0532 111 22 33', '0216 1']);
    expect(toForm(card, { phone: '05321112233' }, 'tr').phones).toHaveLength(1);
  });
  it('boş kişi ve hatalı tarih kaydedilmez', () => {
    const form = toForm(null, {}, 'tr');
    expect(toSave(form, 0, account, 'tr')).toBe('contacts.needName');
    expect(toSave({ ...form, name: 'Ali', birthday: '99' }, 0, account, 'tr')).toBe('contacts.badBirthday');
  });
});

describe('Tekrarlanan kişiler', () => {
  const person = (id: number, name: string) => ({ id, name, starred: false, photo: '' });
  it('aynı numara veya aynı tam ad eşleşir; tek kelimelik ad ve kısa numara eşleşmez', () => {
    const contacts = [
      person(1, 'Ali'),
      person(2, 'Ali'),
      person(3, 'Ayşe Yılmaz'),
      person(4, 'AYŞE  YILMAZ'),
      person(5, 'Can'),
      person(6, 'Can İş'),
      person(7, 'Acil'),
      person(8, 'Polis'),
    ];
    const phones = [
      { contactId: 5, number: '0532 111 22 33' },
      { contactId: 6, number: '+905321112233' },
      { contactId: 7, number: '112' },
      { contactId: 8, number: '112' },
    ];
    expect(findDuplicates(contacts, phones).map(s => [s.key, s.reason])).toEqual([
      ['3-4', 'name'],
      ['5-6', 'number'],
    ]);
  });
});

it('uygulama adresleri okunur, tanınmayanlar yok sayılır', () => {
  expect(parseContactLink('dialwise://contact/5')).toEqual({ page: 'contact', id: 5 });
  expect(parseContactLink('dialwise://new?name=Ali%20Kaya&phone=%2B90555')).toEqual({
    page: 'new',
    prefill: { name: 'Ali Kaya', phone: '+90555' },
  });
  expect(parseContactLink('dialwise://edit/3?email=a%40b.c')).toEqual({
    page: 'edit',
    id: 3,
    prefill: { email: 'a@b.c' },
  });
  expect(parseContactLink('dialwise://lookup?key=0r1-2A')).toEqual({ page: 'lookup', key: '0r1-2A' });
  expect(parseContactLink('dialwise://new?name=%E0%A4%A')).toEqual({ page: 'new', prefill: {} });
  for (const url of ['tel:112', 'dialwise://contact/x', 'dialwise://delete/5', '', null]) {
    expect(parseContactLink(url)).toBeNull();
  }
});

it('QR metni özel karakterleri kaçırır, numarayı sadeleştirir', () => {
  const text = qrText({ ...card, name: 'Kaya; Ali, Dr' });
  expect(text).toContain('FN:Kaya\\; Ali\\, Dr\r\n');
  expect(text).toContain('TEL:05321112233\r\n');
  expect(runs([true, true, false, true])).toEqual([
    [0, 2],
    [3, 1],
  ]);
});
