import { alphabet } from '../src/i18n/format';
import type { Contact } from '../src/native/Contacts';
import {
  buildRows,
  frequentContacts,
  indexCells,
  letterAt,
  rowForLetter,
  searchContacts,
} from '../src/screens/contacts/contactList';

const contact = (id: number, name: string, starred = false): Contact => ({ id, name, starred, photo: '' });
const titles = (rows: ReturnType<typeof buildRows>['rows']) =>
  rows.map(r =>
    r.type === 'header'
      ? `# ${r.title}`
      : r.type === 'frequent'
      ? r.items.map(i => i.contact.name)
      : r.type === 'favorites'
      ? r.items.map(c => c.name)
      : r.contact.name,
  );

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
      '# Favoriler',
      ['Çağla'],
      '# C',
      'Cem',
      '# Ç',
      'Çağla',
      '# I',
      'Ilgaz',
      '# İ',
      'İlker',
      '# #',
      '112 Servis',
    ]);
  });

  it('EN: Ç, C ile; İ, I ile aynı grupta', () => {
    expect(titles(buildRows(contacts.slice(1), 'en', 'Favorites').rows)).toEqual([
      '# Favorites',
      ['Çağla'],
      '# C',
      'Cem',
      'Çağla',
      '# I',
      'Ilgaz',
      'İlker',
    ]);
  });

  it('satır anahtarları benzersiz', () => {
    const keys = buildRows(contacts, 'tr', 'Favoriler').rows.map(r => r.key);
    expect(new Set(keys).size).toBe(keys.length);
  });
});

it('sık arananlar: bağlanmayan ve kayıtsız aramalar sayılmaz, numara en çok kullanılandır', () => {
  const contacts = [contact(1, 'Ali'), contact(2, 'Cem'), contact(3, 'Efe')];
  const phones = [
    { contactId: 1, number: '0555 000 00 01' },
    { contactId: 1, number: '0212 000 00 01' },
    { contactId: 2, number: '0555 000 00 02' },
    { contactId: 3, number: '0555 000 00 03' },
  ];
  const made = (number: string, duration = 30) => ({ number, duration });
  const entries = [
    made('+905550000002'),
    made('+902120000001'),
    made('+905550000001'),
    made('+905550000001'),
    made('+905550000003', 0),
    made('+905559999999'),
    made(''),
  ];
  const items = frequentContacts(entries, contacts, phones);
  expect(items.map(i => [i.contact.name, i.number])).toEqual([
    ['Ali', '+905550000001'],
    ['Cem', '+905550000002'],
  ]);
  expect(frequentContacts(entries, contacts, phones, 1)).toHaveLength(1);

  const { rows, letterRows } = buildRows(contacts, 'tr', 'Favoriler', { title: 'Sık arananlar', items });
  expect(titles(rows).slice(0, 4)).toEqual(['# Sık arananlar', ['Ali', 'Cem'], '# A', 'Ali']);
  expect(letterRows.get('A')).toBe(2);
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

describe('letterAt', () => {
  // 0: favori başlığı, 1: favori, 2: A, 3-4: kişiler, 5: C
  const offsets = [0, 40, 104, 144, 208, 272];
  const letterRows = new Map([
    ['A', 2],
    ['C', 5],
  ]);

  it('en üstteki harfi verir', () => {
    expect(letterAt(letterRows, offsets, 104)).toBe('A');
    expect(letterAt(letterRows, offsets, 271)).toBe('A');
    expect(letterAt(letterRows, offsets, 272)).toBe('C');
  });

  it('favorilerde ve boş listede null', () => {
    expect(letterAt(letterRows, offsets, 0)).toBeNull();
    expect(letterAt(new Map(), [], 50)).toBeNull();
  });
});

it('harf dizini her harfi bir kez kapsar, sembol en sonda tek başınadır', () => {
  for (const lang of ['tr', 'en'] as const) {
    const letters = [...alphabet(lang), '#'];
    const cells = indexCells(letters);
    expect(cells.flat()).toEqual(letters);
    expect(cells[cells.length - 1]).toEqual(['#']);
    expect(cells.length).toBeLessThan(letters.length);
  }
});
