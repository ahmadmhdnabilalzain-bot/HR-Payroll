/**
 * A small QR encoder (U07), written here so a letter's check page can
 * show a scannable code with no network call and no dependency. Byte
 * mode (UTF-8), error correction level M, versions 1 to 10 (up to 213
 * bytes), the eight masks scored by the four penalty rules. The layout
 * follows ISO/IEC 18004; tests/unit/qr.test.ts pins the modules against
 * a reference encoder for fixed inputs and masks.
 */

/** Per version 1..10 at level M: EC codewords per block, then the
 * blocks as [count, data codewords] pairs. */
type Spec = { ec: number; groups: [number, number][] };
const M_TABLE: readonly Spec[] = [
  { ec: 10, groups: [[1, 16]] }, { ec: 16, groups: [[1, 28]] },
  { ec: 26, groups: [[1, 44]] }, { ec: 18, groups: [[2, 32]] },
  { ec: 24, groups: [[2, 43]] }, { ec: 16, groups: [[4, 27]] },
  { ec: 18, groups: [[4, 31]] }, { ec: 22, groups: [[2, 38], [2, 39]] },
  { ec: 22, groups: [[3, 36], [2, 37]] },
  { ec: 26, groups: [[4, 43], [1, 44]] },
];

const ALIGN: readonly (readonly number[])[] = [[], [6, 18], [6, 22],
  [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46],
  [6, 28, 50]];

/** GF(256), polynomial 0x11D. */
const EXP = new Uint8Array(512);
const LOG = new Uint8Array(256);
for (let i = 0, x = 1; i < 255; i++) {
  EXP[i] = x;
  LOG[x] = i;
  x <<= 1;
  if (x & 0x100) x ^= 0x11d;
}
for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255]!;

const mul = (a: number, b: number): number =>
  a === 0 || b === 0 ? 0 : EXP[LOG[a]! + LOG[b]!]!;

/** Reed-Solomon remainder of `data` for `n` check codewords. */
function rsRemainder(data: readonly number[], n: number): number[] {
  let gen = [1];
  for (let i = 0; i < n; i++) {
    const next = new Array<number>(gen.length + 1).fill(0);
    gen.forEach((c, j) => {
      next[j] = next[j]! ^ c;
      next[j + 1] = next[j + 1]! ^ mul(c, EXP[i]!);
    });
    gen = next;
  }
  const out = new Array<number>(n).fill(0);
  for (const d of data) {
    const f = d ^ out[0]!;
    out.shift();
    out.push(0);
    for (let i = 0; i < n; i++) out[i] = out[i]! ^ mul(gen[i + 1]!, f);
  }
  return out;
}

const dataSize = (v: number): number => {
  return M_TABLE[v - 1]!.groups.reduce((n, [c, d]) => n + c * d, 0);
};

/** The smallest version that holds `bytes` bytes, or 0 when none does. */
function versionFor(bytes: number): number {
  for (let v = 1; v <= 10; v++) {
    const head = 4 + (v < 10 ? 8 : 16);
    if (head + bytes * 8 <= dataSize(v) * 8) return v;
  }
  return 0;
}

/** The data codewords: mode, length, bytes, terminator and padding. */
function dataWords(bytes: Uint8Array, v: number): number[] {
  const bits: number[] = [];
  const put = (val: number, len: number): void => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
  };
  put(0b0100, 4);
  put(bytes.length, v < 10 ? 8 : 16);
  bytes.forEach((b) => put(b, 8));
  const cap = dataSize(v) * 8;
  put(0, Math.min(4, cap - bits.length));
  while (bits.length % 8 !== 0) bits.push(0);
  const words: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    words.push(parseInt(bits.slice(i, i + 8).join(""), 2));
  }
  for (let pad = 0xec; words.length < dataSize(v);
    pad = pad === 0xec ? 0x11 : 0xec) words.push(pad);
  return words;
}

/** Split into blocks, add check words, interleave. */
function interleave(words: number[], v: number): number[] {
  const { ec, groups } = M_TABLE[v - 1]!;
  const blocks: number[][] = [];
  let at = 0;
  for (const [count, size] of groups) {
    for (let i = 0; i < count; i++) {
      blocks.push(words.slice(at, at + size));
      at += size;
    }
  }
  const checks = blocks.map((b) => rsRemainder(b, ec));
  const out: number[] = [];
  const longest = Math.max(...blocks.map((b) => b.length));
  for (let i = 0; i < longest; i++) {
    blocks.forEach((b) => { if (i < b.length) out.push(b[i]!); });
  }
  for (let i = 0; i < ec; i++) checks.forEach((c) => out.push(c[i]!));
  return out;
}

const bit = (n: number, i: number): boolean => ((n >>> i) & 1) === 1;

const MASKS: readonly ((x: number, y: number) => boolean)[] = [
  (x, y) => (x + y) % 2 === 0,
  (_x, y) => y % 2 === 0,
  (x) => x % 3 === 0,
  (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
  (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
  (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
];

/** Penalty score of a finished matrix (lower is better). */
function penalty(m: boolean[][]): number {
  const n = m.length;
  let score = 0;
  const lines = (get: (i: number, j: number) => boolean): void => {
    for (let i = 0; i < n; i++) {
      let run = 1;
      for (let j = 1; j <= n; j++) {
        if (j < n && get(i, j) === get(i, j - 1)) { run++; continue; }
        if (run >= 5) score += 3 + (run - 5);
        run = 1;
      }
      const row = Array.from({ length: n }, (_, j) => get(i, j) ? "1" : "0")
        .join("");
      for (const pat of ["10111010000", "00001011101"]) {
        for (let k = row.indexOf(pat); k >= 0;
          k = row.indexOf(pat, k + 1)) score += 40;
      }
    }
  };
  lines((i, j) => m[i]![j]!);
  lines((i, j) => m[j]![i]!);
  for (let y = 0; y < n - 1; y++) {
    for (let x = 0; x < n - 1; x++) {
      const c = m[y]![x]!;
      if (c === m[y]![x + 1] && c === m[y + 1]![x] &&
        c === m[y + 1]![x + 1]) score += 3;
    }
  }
  const dark = m.flat().filter(Boolean).length;
  const total = n * n;
  score += (Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1) * 10;
  return score;
}

/**
 * The code's modules, true for dark, with no quiet zone. `mask` forces
 * a mask (for tests); by default the lowest-penalty one is used.
 * Throws when the text is longer than 213 bytes.
 */
export function qrModules(text: string, mask?: number): boolean[][] {
  const bytes = new TextEncoder().encode(text);
  const v = versionFor(bytes.length);
  if (v === 0) throw new Error("QR: text too long");
  const n = 17 + v * 4;
  const mod = Array.from({ length: n }, () => new Array<boolean>(n)
    .fill(false));
  const fn = Array.from({ length: n }, () => new Array<boolean>(n)
    .fill(false));
  const set = (x: number, y: number, dark: boolean): void => {
    if (x < 0 || y < 0 || x >= n || y >= n) return;
    mod[y]![x] = dark;
    fn[y]![x] = true;
  };
  for (let i = 0; i < n; i++) {
    set(6, i, i % 2 === 0);
    set(i, 6, i % 2 === 0);
  }
  for (const [cx, cy] of [[3, 3], [n - 4, 3], [3, n - 4]] as const) {
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        const d = Math.max(Math.abs(dx), Math.abs(dy));
        set(cx + dx, cy + dy, d !== 2 && d !== 4);
      }
    }
  }
  const pos = ALIGN[v - 1]!;
  pos.forEach((cy, i) => pos.forEach((cx, j) => {
    const last = pos.length - 1;
    if ((i === 0 && j === 0) || (i === 0 && j === last) ||
      (i === last && j === 0)) return;
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        set(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
      }
    }
  }));
  const format = (m: number): void => {
    const data = m; // level M is 0b00
    let rem = data;
    for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    const bits = ((data << 10) | rem) ^ 0x5412;
    for (let i = 0; i <= 5; i++) set(8, i, bit(bits, i));
    set(8, 7, bit(bits, 6));
    set(8, 8, bit(bits, 7));
    set(7, 8, bit(bits, 8));
    for (let i = 9; i < 15; i++) set(14 - i, 8, bit(bits, i));
    for (let i = 0; i < 8; i++) set(n - 1 - i, 8, bit(bits, i));
    for (let i = 8; i < 15; i++) set(8, n - 15 + i, bit(bits, i));
    set(8, n - 8, true);
  };
  format(0);
  if (v >= 7) {
    let rem = v;
    for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
    const bits = (v << 12) | rem;
    for (let i = 0; i < 18; i++) {
      const a = n - 11 + (i % 3);
      const b = Math.floor(i / 3);
      set(a, b, bit(bits, i));
      set(b, a, bit(bits, i));
    }
  }
  const words = interleave(dataWords(bytes, v), v);
  let k = 0;
  for (let right = n - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < n; vert++) {
      for (let j = 0; j < 2; j++) {
        const x = right - j;
        const y = ((right + 1) & 2) === 0 ? n - 1 - vert : vert;
        if (!fn[y]![x] && k < words.length * 8) {
          mod[y]![x] = bit(words[k >>> 3]!, 7 - (k & 7));
          k++;
        }
      }
    }
  }
  const apply = (m: number): void => {
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        if (!fn[y]![x] && MASKS[m]!(x, y)) mod[y]![x] = !mod[y]![x];
      }
    }
  };
  let best = mask ?? 0;
  if (mask === undefined) {
    let low = Infinity;
    for (let m = 0; m < 8; m++) {
      apply(m);
      format(m);
      const p = penalty(mod);
      if (p < low) { low = p; best = m; }
      apply(m);
    }
  }
  apply(best);
  format(best);
  return mod;
}

/** An SVG path (viewBox 0 0 size size, with the 4-module quiet zone). */
export function qrPath(text: string): { d: string; size: number } {
  const m = qrModules(text);
  const q = 4;
  const parts: string[] = [];
  m.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      if (!row[x]) { x++; continue; }
      let e = x;
      while (e < row.length && row[e]) e++;
      parts.push(`M${x + q} ${y + q}h${e - x}v1h${x - e}z`);
      x = e;
    }
  });
  return { d: parts.join(""), size: m.length + q * 2 };
}
