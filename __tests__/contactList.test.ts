import { alphabet } from '../src/i18n/format';
import type { Contact } from '../src/native/Contacts';
import { buildRows, rowForLetter, searchContacts } from '../src/screens/contacts/contactList';

const contact = (id: number, name: string, starred = false): Contact => ({ id, name, starred, photo: '' });
const titles = (rows: ReturnType<typeof buildRows>['rows']) =>
  rows.map(r => (r.type === 'header' ? `# ${r.title}` : r.contact.name));

describe('buildRows', () => {
  const contacts = [
    contact(1, '112 Servis'),
    contact(2, 'Cem'),
    contact(3, 'Çağla', true),
    contact(4, 'Ilgaz'),
    contact(5, 'İlker'),
  ];

  it('TR: favoriler, Türkçe harf grupları, semboller en sonda', () => {
    expect(titles(buildRows(contacts, 'tr', 'Favoriler').rows)).toEqual([
      '# Favoriler', 'Çağla', '# C', 'Cem', '# Ç', 'Çağla', '# I', 'Ilgaz', '# İ', 'İlker', '# #', '112 Servis',
    ]);
  });

  it('EN: Ç, C ile; İ, I ile aynı grupta', () => {
    expect(titles(buildRows(contacts.slice(1), 'en', 'Favorites').rows)).toEqual([
      '# Favorites', 'Çağla', '# C', 'Cem', 'Çağla', '# I', 'Ilgaz', 'İlker',
    ]);
  });

  it('satır anahtarları benzersiz', () => {
    const keys = buildRows(contacts, 'tr', 'Favoriler').rows.map(r => r.key);
    expect(new Set(keys).size).toBe(keys.length);
  });
});

it('indeks: boş harf sonraki, sonda ise önceki dolu harfe gider', () => {
  const letters = [...alphabet('tr'), '#'];
  const { letterRows } = buildRows([contact(1, 'Çağla'), contact(2, 'Mert')], 'tr', '');
  const at = (letter: string) => rowForLetter(letterRows, letters, letters.indexOf(letter));
  expect(at('Ç')).toBe(0);
  expect(at('D')).toBe(2);
  expect(at('Z')).toBe(2);
  expect(rowForLetter(new Map(), letters, 0)).toBeUndefined();
});

describe('searchContacts', () => {
  const contacts = [contact(1, 'Işık Öz'), contact(2, 'İlker Şahin'), contact(3, 'Mert')];
  const phones = [{ contactId: 3, number: '0555 000 00 03' }];
  const names = (q: string) => searchContacts(contacts, phones, q).map(c => c.name);

  it('Türkçe karakter ve büyük/küçük harf farkı gözetmez', () => {
    expect(names('isik')).toEqual(['Işık Öz']);
    expect(names('İLK')).toEqual(['İlker Şahin']);
    expect(names('sah')).toEqual(['İlker Şahin']);
    expect(names('ert')).toEqual([]);
  });

  it('numara ile bulur', () => {
    expect(names('0555 000')).toEqual(['Mert']);
  });
});
