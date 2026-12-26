/**
 * Small QR code maker (byte mode, error level M, versions 1-6: up to 106 bytes), so ID cards need
 * no extra package and work offline.
 */

const EC_WORDS = [0, 10, 16, 26, 18, 24, 16]; // per block
const BLOCKS = [0, 1, 1, 1, 2, 2, 4];
const TOTAL_WORDS = [0, 26, 44, 70, 100, 134, 172];

const EXP = [];
const LOG = [];
for (let i = 0, x = 1; i < 255; i += 1) {
  EXP[i] = x;
  LOG[x] = i;
  x = x & 128 ? (x << 1) ^ 0x11d : x << 1;
}
const mul = (a, b) => (a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0);

function errorWords(data, count) {
  let gen = [1];
  for (let i = 0; i < count; i += 1) {
    const next = [...gen, 0];
    gen.forEach((g, j) => { next[j + 1] ^= mul(g, EXP[i]); });
    gen = next;
  }
  const rest = [...data, ...new Array(count).fill(0)];
  for (let i = 0; i < data.length; i += 1) {
    const lead = rest[i];
    gen.forEach((g, j) => { rest[i + j] ^= mul(g, lead); });
  }
  return rest.slice(data.length);
}

const MASKS = [
  (r, c) => (r + c) % 2 === 0,
  r => r % 2 === 0,
  (r, c) => c % 3 === 0,
  (r, c) => (r + c) % 3 === 0,
  (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
  (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
  (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
  (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0
];

function penalty(m) {
  const n = m.length;
  let score = 0;
  let dark = 0;
  const lines = [...m, ...m.map((_, c) => m.map(row => row[c]))];
  lines.forEach(line => {
    let run = 1;
    for (let i = 1; i <= n; i += 1) {
      if (i < n && line[i] === line[i - 1]) run += 1;
      else {
        if (run >= 5) score += run - 2;
        run = 1;
      }
    }
    const s = line.map(v => (v ? '1' : '0')).join('');
    for (let i = 0; i + 11 <= n; i += 1) {
      const part = s.slice(i, i + 11);
      if (part === '10111010000' || part === '00001011101') score += 40;
    }
  });
  for (let r = 0; r < n; r += 1) {
    for (let c = 0; c < n; c += 1) {
      if (m[r][c]) dark += 1;
      if (r && c && m[r][c] === m[r - 1][c] && m[r][c] === m[r][c - 1] && m[r][c] === m[r - 1][c - 1]) score += 3;
    }
  }
  return score + Math.floor(Math.abs((dark * 20) / (n * n) - 10)) * 10;
}

/** Returns a square matrix of booleans (true = dark), or null when the text is too long. */
export function qrMatrix(text) {
  const bytes = Array.from(new TextEncoder().encode(String(text)));
  let version = 1;
  while (version <= 6 && bytes.length > TOTAL_WORDS[version] - EC_WORDS[version] * BLOCKS[version] - 2) version += 1;
  if (version > 6) return null;

  const ec = EC_WORDS[version];
  const blocks = BLOCKS[version];
  const dataWords = TOTAL_WORDS[version] - ec * blocks;
  let bits = `0100${bytes.length.toString(2).padStart(8, '0')}${bytes.map(b => b.toString(2).padStart(8, '0')).join('')}0000`;
  bits = bits.padEnd(Math.ceil(bits.length / 8) * 8, '0');
  const data = bits.match(/.{8}/g).map(b => parseInt(b, 2));
  for (let i = 0; data.length < dataWords; i += 1) data.push(i % 2 ? 0x11 : 0xec);

  const size = dataWords / blocks;
  const dataBlocks = Array.from({ length: blocks }, (_, i) => data.slice(i * size, (i + 1) * size));
  const ecBlocks = dataBlocks.map(b => errorWords(b, ec));
  const words = [];
  for (let i = 0; i < size; i += 1) dataBlocks.forEach(b => words.push(b[i]));
  for (let i = 0; i < ec; i += 1) ecBlocks.forEach(b => words.push(b[i]));
  const stream = words.map(w => w.toString(2).padStart(8, '0')).join('');

  const n = 17 + version * 4;
  const base = Array.from({ length: n }, () => new Array(n).fill(null));
  const square = (row, col, radius, isDark) => {
    for (let r = -radius; r <= radius; r += 1) {
      for (let c = -radius; c <= radius; c += 1) {
        if (base[row + r] && base[row + r][col + c] !== undefined) {
          base[row + r][col + c] = isDark(Math.max(Math.abs(r), Math.abs(c)));
        }
      }
    }
  };
  [[3, 3], [3, n - 4], [n - 4, 3]].forEach(([r, c]) => square(r, c, 4, d => d !== 2 && d !== 4));
  if (version > 1) square(n - 7, n - 7, 2, d => d !== 1);
  for (let i = 8; i < n - 8; i += 1) {
    base[6][i] = i % 2 === 0;
    base[i][6] = i % 2 === 0;
  }

  const setFormat = (m, mask) => {
    let rem = mask; // level M is 00, so the five data bits are just the mask number
    for (let i = 0; i < 10; i += 1) rem = (rem << 1) ^ ((rem >> 9) * 0x537);
    const code = ((mask << 10) | rem) ^ 0x5412;
    const bit = i => ((code >> i) & 1) === 1;
    for (let i = 0; i < 6; i += 1) m[i][8] = bit(i);
    m[7][8] = bit(6);
    m[8][8] = bit(7);
    m[8][7] = bit(8);
    for (let i = 9; i < 15; i += 1) m[8][14 - i] = bit(i);
    for (let i = 0; i < 8; i += 1) m[8][n - 1 - i] = bit(i);
    for (let i = 8; i < 15; i += 1) m[n - 15 + i][8] = bit(i);
    m[n - 8][8] = true;
  };
  setFormat(base, 0); // reserves the cells

  let best = null;
  MASKS.forEach((test, mask) => {
    const m = base.map(row => [...row]);
    let i = 0;
    for (let right = n - 1; right > 0; right -= 2) {
      if (right === 6) right = 5;
      for (let step = 0; step < n; step += 1) {
        const upward = ((right + 1) & 2) === 0;
        const r = upward ? n - 1 - step : step;
        for (let c = right; c > right - 2; c -= 1) {
          if (base[r][c] === null) {
            m[r][c] = (stream[i] === '1') !== test(r, c);
            i += 1;
          }
        }
      }
    }
    setFormat(m, mask);
    const score = penalty(m);
    if (!best || score < best.score) best = { m, score };
  });
  return best.m;
}

/** QR code as an image address, or '' when the text is too long. */
export function qrImage(text, color = '#000000') {
  const m = qrMatrix(text);
  if (!m) return '';
  const path = m.map((row, r) => row.map((dark, c) => (dark ? `M${c} ${r}h1v1h-1z` : '')).join('')).join('');
  const px = m.length * 16;
  return `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="0 0 ${m.length} ${m.length}" shape-rendering="crispEdges"><path fill="${color}" d="${path}"/></svg>`
  )}`;
}
