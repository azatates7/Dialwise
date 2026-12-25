/* eslint-disable no-bitwise -- GF(256) toplaması XOR'dur */
import { alignment, encodeQr, formatBits, MASKS, Matrix, multiply, versionBits } from '../src/utils/qr';

// Standarttaki (ISO/IEC 18004) M düzeyi blok yapısı: [düzeltme baytı, [blok sayısı, veri baytı]...]
const SPEC: Record<number, [number, [number, number][]]> = {
  1: [10, [[1, 16]]],
  3: [26, [[1, 44]]],
  5: [24, [[2, 43]]],
  7: [18, [[4, 31]]],
  10: [
    26,
    [
      [4, 43],
      [1, 44],
    ],
  ],
  14: [
    24,
    [
      [4, 40],
      [5, 41],
    ],
  ],
};

/** Kodu bağımsız olarak geri okur; blokların hata düzeltme denetimini de yapar. */
function decode(m: Matrix): string {
  const size = m.length;
  const version = (size - 17) / 4;
  const format = Array.from({ length: 15 }, (_, i) =>
    i < 6 ? m[i][8] : i < 8 ? m[i + 1][8] : i === 8 ? m[8][7] : m[8][14 - i],
  ).reduce((v, on, i) => v + (on ? 2 ** i : 0), 0);
  const mask = [0, 1, 2, 3, 4, 5, 6, 7].find(k => formatBits(k) === format) as number;
  const centers = alignment(version);
  const reserved = (x: number, y: number) => {
    const corner = (x < 9 && y < 9) || (x >= size - 8 && y < 9) || (x < 9 && y >= size - 8);
    const versionArea = version >= 7 && ((x < 6 && y >= size - 11) || (y < 6 && x >= size - 11));
    const aligned = centers.some(cy =>
      centers.some(cx => {
        const [far, near] = [size - 7, 6];
        const finder = (cx === near && cy === near) || (cx === far && cy === near) || (cx === near && cy === far);
        return !finder && Math.abs(x - cx) <= 2 && Math.abs(y - cy) <= 2;
      }),
    );
    return corner || versionArea || aligned || x === 6 || y === 6;
  };
  const bits: number[] = [];
  let up = true;
  for (let right = size - 1; right > 0; right -= 2) {
    right -= right === 6 ? 1 : 0;
    for (let i = 0; i < size; i++) {
      const y = up ? size - 1 - i : i;
      for (const x of [right, right - 1]) {
        if (!reserved(x, y)) {
          bits.push(m[y][x] !== MASKS[mask](x, y) ? 1 : 0);
        }
      }
    }
    up = !up;
  }
  const words = Array.from({ length: Math.floor(bits.length / 8) }, (_, i) =>
    parseInt(bits.slice(i * 8, i * 8 + 8).join(''), 2),
  );
  const [ecc, groups] = SPEC[version];
  const lengths = groups.flatMap(([count, length]) => Array<number>(count).fill(length));
  const blocks: number[][] = lengths.map(() => []);
  let at = 0;
  for (let i = 0; i < Math.max(...lengths); i++) {
    lengths.forEach((length, b) => i < length && blocks[b].push(words[at++]));
  }
  const data = blocks.map(b => [...b]);
  for (let i = 0; i < ecc; i++) {
    blocks.forEach(b => b.push(words[at++]));
  }
  // Doğru düzeltme baytlarıyla blok, üretecin her kökünde sıfırdır.
  for (const block of blocks) {
    for (let i = 0, root = 1; i < ecc; i++, root = multiply(root, 2)) {
      expect(block.reduce((sum, w) => multiply(sum, root) ^ w, 0)).toBe(0);
    }
  }
  const stream = data
    .flat()
    .map(w => w.toString(2).padStart(8, '0'))
    .join('');
  expect(stream.slice(0, 4)).toBe('0100');
  const lengthBits = version < 10 ? 8 : 16;
  const length = parseInt(stream.slice(4, 4 + lengthBits), 2);
  const bytes = Array.from({ length }, (_, i) =>
    parseInt(stream.slice(4 + lengthBits + i * 8, 12 + lengthBits + i * 8), 2),
  );
  return decodeURIComponent(bytes.map(b => `%${b.toString(16).padStart(2, '0')}`).join(''));
}

it('biçim, sürüm ve hizalama bilgisi standarttaki değerlerdir', () => {
  expect(formatBits(0).toString(2).padStart(15, '0')).toBe('101010000010010');
  expect(formatBits(5).toString(2).padStart(15, '0')).toBe('100000011001110');
  expect(versionBits(7).toString(2).padStart(18, '0')).toBe('000111110010010100');
  expect(alignment(2)).toEqual([6, 18]);
  expect(alignment(7)).toEqual([6, 22, 38]);
  expect(alignment(14)).toEqual([6, 26, 46, 66]);
  expect(alignment(20)).toEqual([6, 34, 62, 90]);
});

it.each([
  [1, 'Ali'],
  [3, 'x'.repeat(40)],
  [5, 'Çağrı Öztürk '.repeat(4)],
  [7, 'y'.repeat(120)],
  [10, 'z'.repeat(210)],
  [14, '🎂ş€a'.repeat(35)],
])('sürüm %i geri okunur', (version, text) => {
  const matrix = encodeQr(text) as Matrix;
  expect(matrix).toHaveLength(version * 4 + 17);
  expect(decode(matrix)).toBe(text);
});

it('sığmayan metin için kod üretilmez', () => expect(encodeQr('x'.repeat(700))).toBeNull());
