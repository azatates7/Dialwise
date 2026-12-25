/* eslint-disable no-bitwise -- GF(256) toplaması XOR'dur */
// QR kod üretir (ISO/IEC 18004): bayt kipi, M düzeyi hata düzeltme, sürüm 1–20. Kod uygulamadan çıkmadan çizilir.

const MAX_VERSION = 20;
/** M düzeyi, sürüm sırasıyla: blok başına düzeltme baytı ve blok sayısı. */
const ECC = [10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26];
const BLOCKS = [1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16];
/** Biçim bilgisindeki M düzeyi. */
const LEVEL = 0;

export type Matrix = boolean[][];

/** Metin sığmazsa null. */
export function encodeQr(text: string): Matrix | null {
  const bytes = utf8(text);
  for (let version = 1; version <= MAX_VERSION; version++) {
    const capacity = dataCodewords(version);
    const lengthBits = version < 10 ? 8 : 16;
    if (4 + lengthBits + bytes.length * 8 <= capacity * 8) {
      return draw(version, interleave(version, pack(bytes, lengthBits, capacity)));
    }
  }
  return null;
}

function utf8(text: string): number[] {
  return [...text].flatMap(char => {
    const code = char.codePointAt(0) as number;
    const rest = (count: number) =>
      Array.from({ length: count }, (_, i) => 128 + (Math.floor(code / 64 ** (count - 1 - i)) % 64));
    if (code < 0x80) {
      return [code];
    }
    if (code < 0x800) {
      return [192 + Math.floor(code / 64), ...rest(1)];
    }
    return code < 0x10000 ? [224 + Math.floor(code / 4096), ...rest(2)] : [240 + Math.floor(code / 262144), ...rest(3)];
  });
}

/** Veri ve düzeltme için kullanılabilen bit sayısı. */
function rawBits(version: number): number {
  let bits = (16 * version + 128) * version + 64;
  if (version >= 2) {
    const align = Math.floor(version / 7) + 2;
    bits -= (25 * align - 10) * align - 55;
    if (version >= 7) {
      bits -= 36;
    }
  }
  return bits;
}

const dataCodewords = (version: number) => Math.floor(rawBits(version) / 8) - ECC[version - 1] * BLOCKS[version - 1];

function pack(bytes: number[], lengthBits: number, capacity: number): number[] {
  const bits: number[] = [];
  const push = (value: number, count: number) => {
    for (let i = count - 1; i >= 0; i--) {
      bits.push(Math.floor(value / 2 ** i) % 2);
    }
  };
  push(4, 4);
  push(bytes.length, lengthBits);
  bytes.forEach(b => push(b, 8));
  push(0, Math.min(4, capacity * 8 - bits.length));
  push(0, (8 - (bits.length % 8)) % 8);
  const words: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    words.push(bits.slice(i, i + 8).reduce((value, bit) => value * 2 + bit, 0));
  }
  for (let pad = 0xec; words.length < capacity; pad = pad === 0xec ? 0x11 : 0xec) {
    words.push(pad);
  }
  return words;
}

// GF(256), 0x11d.
const EXP: number[] = [];
const LOG: number[] = [];
for (let i = 0, x = 1; i < 255; i++) {
  EXP[i] = x;
  LOG[x] = i;
  x *= 2;
  if (x > 255) {
    x = (x - 256) ^ 0x1d;
  }
}
export const multiply = (a: number, b: number) => (a === 0 || b === 0 ? 0 : EXP[(LOG[a] + LOG[b]) % 255]);

function correction(data: number[], degree: number): number[] {
  let generator = [1];
  for (let i = 0; i < degree; i++) {
    const next: number[] = Array(generator.length + 1).fill(0);
    generator.forEach((c, j) => {
      next[j] ^= c;
      next[j + 1] ^= multiply(c, EXP[i]);
    });
    generator = next;
  }
  const rest: number[] = Array(degree).fill(0);
  for (const byte of data) {
    const factor = byte ^ (rest.shift() as number);
    rest.push(0);
    for (let i = 0; i < degree; i++) {
      rest[i] ^= multiply(generator[i + 1], factor);
    }
  }
  return rest;
}

/** Veri bloklara bölünür, blokların baytları sırayla karıştırılır. */
function interleave(version: number, data: number[]): number[] {
  const count = BLOCKS[version - 1];
  const short = Math.floor(data.length / count);
  const longer = data.length % count;
  const blocks: number[][] = [];
  for (let i = 0, start = 0; i < count; i++) {
    const length = short + (i >= count - longer ? 1 : 0);
    blocks.push(data.slice(start, start + length));
    start += length;
  }
  const checks = blocks.map(block => correction(block, ECC[version - 1]));
  const mix = (parts: number[][], length: number) =>
    Array.from({ length }, (_, i) => parts.filter(p => i < p.length).map(p => p[i])).flat();
  return [...mix(blocks, short + 1), ...mix(checks, ECC[version - 1])];
}

export function alignment(version: number): number[] {
  if (version === 1) {
    return [];
  }
  const count = Math.floor(version / 7) + 2;
  const step = Math.ceil((version * 4 + 4) / (count * 2 - 2)) * 2;
  const last = version * 4 + 10;
  return [6, ...Array.from({ length: count - 1 }, (_, i) => last - (count - 2 - i) * step)];
}

export const MASKS: ((x: number, y: number) => boolean)[] = [
  (x, y) => (x + y) % 2 === 0,
  (_, y) => y % 2 === 0,
  x => x % 3 === 0,
  (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
  (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
  (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
];

const bit = (value: number, i: number) => Math.floor(value / 2 ** i) % 2 === 1;

export function formatBits(mask: number): number {
  const data = LEVEL * 8 + mask;
  let rest = data;
  for (let i = 0; i < 10; i++) {
    rest = (rest * 2) ^ (bit(rest, 9) ? 0x537 : 0);
  }
  return (data * 1024 + rest) ^ 0x5412;
}

export function versionBits(version: number): number {
  let rest = version;
  for (let i = 0; i < 12; i++) {
    rest = (rest * 2) ^ (bit(rest, 11) ? 0x1f25 : 0);
  }
  return version * 4096 + rest;
}

function draw(version: number, words: number[]): Matrix {
  const size = version * 4 + 17;
  const dark: Matrix = Array.from({ length: size }, () => Array(size).fill(false));
  const fixed: Matrix = Array.from({ length: size }, () => Array(size).fill(false));
  const set = (x: number, y: number, on: boolean) => {
    if (x >= 0 && y >= 0 && x < size && y < size) {
      dark[y][x] = on;
      fixed[y][x] = true;
    }
  };

  for (let i = 0; i < size; i++) {
    set(6, i, i % 2 === 0);
    set(i, 6, i % 2 === 0);
  }
  for (const [cx, cy] of [
    [3, 3],
    [size - 4, 3],
    [3, size - 4],
  ]) {
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        const ring = Math.max(Math.abs(dx), Math.abs(dy));
        set(cx + dx, cy + dy, ring !== 2 && ring !== 4);
      }
    }
  }
  const centers = alignment(version);
  const last = centers.length - 1;
  centers.forEach((cy, i) =>
    centers.forEach((cx, j) => {
      if ((i === 0 && j === 0) || (i === 0 && j === last) || (i === last && j === 0)) {
        return;
      }
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          set(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
        }
      }
    }),
  );

  const drawFormat = (mask: number) => {
    const bits = formatBits(mask);
    for (let i = 0; i < 15; i++) {
      const on = bit(bits, i);
      // Sol üst köşenin çevresi.
      if (i < 6) {
        set(8, i, on);
      } else if (i < 8) {
        set(8, i + 1, on);
      } else if (i === 8) {
        set(7, 8, on);
      } else {
        set(14 - i, 8, on);
      }
      // İkinci kopya: sağ üst ve sol alt.
      if (i < 8) {
        set(size - 1 - i, 8, on);
      } else {
        set(8, size - 15 + i, on);
      }
    }
    set(8, size - 8, true);
  };
  drawFormat(0);
  if (version >= 7) {
    const bits = versionBits(version);
    for (let i = 0; i < 18; i++) {
      const [a, b] = [size - 11 + (i % 3), Math.floor(i / 3)];
      set(a, b, bit(bits, i));
      set(b, a, bit(bits, i));
    }
  }

  // Veri, sağ alttan başlayıp ikişer sütunla yukarı aşağı yerleşir.
  let index = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) {
      right = 5;
    }
    const upward = Math.floor((size - 1 - right) / 2) % 2 === 0;
    for (let i = 0; i < size; i++) {
      const y = upward ? size - 1 - i : i;
      for (const x of [right, right - 1]) {
        if (!fixed[y][x]) {
          dark[y][x] = index < words.length * 8 && bit(words[Math.floor(index / 8)], 7 - (index % 8));
          index++;
        }
      }
    }
  }

  let best: Matrix = dark;
  let bestScore = Infinity;
  MASKS.forEach((masked, mask) => {
    drawFormat(mask);
    const candidate = dark.map((row, y) => row.map((on, x) => (fixed[y][x] ? on : on !== masked(x, y))));
    const score = penalty(candidate);
    if (score < bestScore) {
      best = candidate;
      bestScore = score;
    }
  });
  return best;
}

/** Okuyucuyu yanıltan desenlerin puanı: uzun şeritler, kareler, köşe benzeri diziler ve renk dengesizliği. */
function penalty(m: Matrix): number {
  const size = m.length;
  let score = 0;
  const lines = [...m, ...m.map((_, x) => m.map(row => row[x]))];
  for (const line of lines) {
    let run = 1;
    for (let i = 1; i <= size; i++) {
      if (i < size && line[i] === line[i - 1]) {
        run++;
      } else {
        score += run >= 5 ? run - 2 : 0;
        run = 1;
      }
    }
    const text = line.map(on => (on ? '1' : '0')).join('');
    for (const pattern of ['10111010000', '00001011101']) {
      for (let at = text.indexOf(pattern); at >= 0; at = text.indexOf(pattern, at + 1)) {
        score += 40;
      }
    }
  }
  let darkCount = 0;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      darkCount += m[y][x] ? 1 : 0;
      if (x > 0 && y > 0 && m[y][x] === m[y - 1][x] && m[y][x] === m[y][x - 1] && m[y][x] === m[y - 1][x - 1]) {
        score += 3;
      }
    }
  }
  return score + Math.floor(Math.abs((darkCount * 100) / (size * size) - 50) / 5) * 10;
}
