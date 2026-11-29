import { inflate as browserInflate, type Inflate } from "./inflate";
import type { RefusalReason } from "./types";

/**
 * A small PDF text extractor, no library. It reads the text a file
 * really contains (uncompressed and Flate content streams, simple
 * fonts) and where each run sits on the page. It refuses, in words,
 * what it cannot read: images, encrypted files, composite fonts whose
 * glyph ids are not text, other stream filters. It never looks at the
 * file name or guesses what a document is.
 *
 * Positions are estimates: a character is taken as half the font size
 * wide. They place a highlight, nothing more.
 */
export const MAX_BYTES = 12 * 1024 * 1024;
export const MAX_PAGES = 40;
/** Document-wide limits, so many small streams cannot add up. */
export const MAX_TOTAL_DECODED = 8 * 1024 * 1024;
export const MAX_STREAMS = 200;
export const MAX_STREAMS_PER_PAGE = 20;
export const MAX_WALK = 2000;

class Budget extends Error {}

export interface RawRun { x: number; y: number; size: number; text: string }
export interface RawPage { width: number; height: number; runs: RawRun[] }

export type PdfRead =
  | { ok: true; pages: RawPage[]; notes: string[] }
  | { ok: false; reason: RefusalReason; message: string };

const rx = (parts: string[], flags: string): RegExp =>
  new RegExp(parts.join(""), flags);

const fail = (reason: RefusalReason, message: string): PdfRead =>
  ({ ok: false, reason, message });

interface Obj { num: number; dict: string; data: Uint8Array | null }

const HIGH: Record<number, number> = {
  0x80: 0x20ac, 0x82: 0x201a, 0x83: 0x0192, 0x84: 0x201e, 0x85: 0x2026,
  0x86: 0x2020, 0x87: 0x2021, 0x88: 0x02c6, 0x89: 0x2030, 0x8a: 0x0160,
  0x8b: 0x2039, 0x8c: 0x0152, 0x8e: 0x017d, 0x91: 0x2018, 0x92: 0x2019,
  0x93: 0x201c, 0x94: 0x201d, 0x95: 0x2022, 0x96: 0x2013, 0x97: 0x2014,
  0x98: 0x02dc, 0x99: 0x2122, 0x9a: 0x0161, 0x9b: 0x203a, 0x9c: 0x0153,
  0x9e: 0x017e, 0x9f: 0x0178,
};

const latin1 = (b: Uint8Array): string => new TextDecoder("latin1").decode(b);

/** The objects of the file, in file order, with their stream bytes. */
function parseObjects(bytes: Uint8Array, src: string): Obj[] {
  const out: Obj[] = [];
  const head = /(\d+)\s+(\d+)\s+obj\b/g;
  let m: RegExpExecArray | null;
  while ((m = head.exec(src)) !== null) {
    const from = head.lastIndex;
    const end = src.indexOf("endobj", from);
    const stop = end < 0 ? src.length : end;
    const st = /\bstream(?:\r\n|\n|\r)/.exec(src.slice(from, stop + 0));
    const sk = st === null ? -1 : from + st.index;
    if (st === null || sk < 0) {
      out.push({ num: Number(m[1]), dict: src.slice(from, stop),
        data: null });
      head.lastIndex = Math.max(head.lastIndex, stop);
      continue;
    }
    const dict = src.slice(from, sk);
    const start = sk + st[0].length;
    const len = /\/Length\s+(\d+)(?!\s+\d+\s+R)/.exec(dict);
    let dataEnd = -1;
    if (len !== null) {
      const at = start + Number(len[1]);
      if (/^\s*endstream/.test(src.slice(at, at + 12))) dataEnd = at;
    }
    if (dataEnd < 0) {
      const es = src.indexOf("endstream", start);
      dataEnd = es < 0 ? src.length : es;
      if (src[dataEnd - 1] === "\n") dataEnd--;
      if (src[dataEnd - 1] === "\r") dataEnd--;
    }
    out.push({ num: Number(m[1]), dict, data: bytes.subarray(start,
      dataEnd) });
    head.lastIndex = Math.max(head.lastIndex, dataEnd);
  }
  return out;
}

const refs = (s: string): number[] =>
  [...s.matchAll(/(\d+)\s+\d+\s+R/g)].map((x) => Number(x[1]));

function mediaBox(dict: string, fallback: number[]): number[] {
  const m = /\/MediaBox\s*\[\s*([-\d.\s]+)\]/.exec(dict);
  if (m === null) return fallback;
  const n = m[1]!.trim().split(/\s+/).map(Number);
  return n.length === 4 && n.every(Number.isFinite) ? n : fallback;
}

type Mat = [number, number, number, number, number, number];
const mul = (m: Mat, c: Mat): Mat => [
  m[0] * c[0] + m[1] * c[2], m[0] * c[1] + m[1] * c[3],
  m[2] * c[0] + m[3] * c[2], m[2] * c[1] + m[3] * c[3],
  m[4] * c[0] + m[5] * c[2] + c[4], m[4] * c[1] + m[5] * c[3] + c[5]];

type Tok = { t: "num"; v: number } | { t: "str"; v: string } |
  { t: "name"; v: string } | { t: "op"; v: string } |
  { t: "arr"; v: Tok[] };

const WS = /[\s\0]/;
const DELIM = /[\s\0()<>[\]{}/%]/;

/** One content stream as tokens. Inline images are skipped. */
function tokenise(s: string): Tok[] {
  let i = 0;
  const stack: Tok[][] = [[]];
  const push = (t: Tok): void => { stack[stack.length - 1]!.push(t); };
  while (i < s.length) {
    const c = s[i]!;
    if (WS.test(c)) { i++; continue; }
    if (c === "%") {
      while (i < s.length && s[i] !== "\n" && s[i] !== "\r") i++;
      continue;
    }
    if (c === "(") {
      let depth = 1, out = "";
      i++;
      while (i < s.length && depth > 0) {
        const d = s[i]!;
        if (d === "\\") {
          const n = s[i + 1] ?? "";
          const oct = /^[0-7]{1,3}/.exec(s.slice(i + 1, i + 4));
          if (oct !== null) {
            out += String.fromCharCode(parseInt(oct[0], 8) & 255);
            i += 1 + oct[0].length;
          } else {
            const map: Record<string, string> = { n: "\n", r: "\r",
              t: "\t", b: "\b", f: "\f" };
            if (n !== "\n" && n !== "\r") out += map[n] ?? n;
            i += 2;
          }
          continue;
        }
        if (d === "(") depth++;
        if (d === ")") { depth--; if (depth === 0) { i++; break; } }
        out += d;
        i++;
      }
      push({ t: "str", v: out });
      continue;
    }
    if (c === "<" && s[i + 1] !== "<") {
      const e = s.indexOf(">", i);
      const hex = s.slice(i + 1, e < 0 ? s.length : e).replace(/\s/g, "");
      let out = "";
      for (let k = 0; k < hex.length; k += 2) {
        out += String.fromCharCode(parseInt(hex.slice(k, k + 2)
          .padEnd(2, "0"), 16) || 0);
      }
      push({ t: "str", v: out });
      i = e < 0 ? s.length : e + 1;
      continue;
    }
    if (c === "<" || c === ">") { i += s[i + 1] === c ? 2 : 1; continue; }
    if (c === "[") { stack.push([]); i++; continue; }
    if (c === "]") {
      const arr = stack.length > 1 ? stack.pop()! : [];
      push({ t: "arr", v: arr });
      i++;
      continue;
    }
    if (c === "/") {
      let j = i + 1;
      while (j < s.length && !DELIM.test(s[j]!)) j++;
      push({ t: "name", v: s.slice(i + 1, j) });
      i = j;
      continue;
    }
    let j = i;
    while (j < s.length && !DELIM.test(s[j]!)) j++;
    if (j === i) { i++; continue; }
    const w = s.slice(i, j);
    i = j;
    if (/^[-+]?(\d+\.?\d*|\.\d+)$/.test(w)) push({ t: "num", v: Number(w) });
    else if (w === "BI") {
      const e = s.indexOf("EI", i);
      i = e < 0 ? s.length : e + 2;
    } else push({ t: "op", v: w });
  }
  return stack[0] ?? [];
}

const toText = (raw: string): string => {
  let out = "";
  for (const ch of raw) {
    const code = ch.charCodeAt(0);
    if (code < 32) { if (code === 9 || code === 10) out += " "; continue; }
    out += String.fromCharCode(HIGH[code] ?? code);
  }
  return out;
};

const PRINTABLE = /[ -~ -ɏ–—‘-”•€…™]/;

/** Runs from one page's content, positions flipped to a top origin. */
function interpret(content: string, box: number[]): RawRun[] {
  const runs: RawRun[] = [];
  const toks = tokenise(content);
  const [x0, , , y1] = box as [number, number, number, number];
  let ctm: Mat = [1, 0, 0, 1, 0, 0];
  const saved: Mat[] = [];
  let tm: Mat = [1, 0, 0, 1, 0, 0], tlm: Mat = [1, 0, 0, 1, 0, 0];
  let size = 10, lead = 0;
  const nums: number[] = [];
  const show = (text: string): void => {
    const t = toText(text);
    if (t.trim() === "") { advance(t.length); return; }
    const X = tm[4] * ctm[0] + tm[5] * ctm[2] + ctm[4];
    const Y = tm[4] * ctm[1] + tm[5] * ctm[3] + ctm[5];
    const scale = Math.abs(tm[3]) || Math.abs(tm[1]) || 1;
    const eff = Math.abs(size * scale * (Math.abs(ctm[3]) || 1));
    runs.push({ x: X - x0, y: y1 - Y, size: eff, text: t });
    advance(t.length);
  };
  const advance = (n: number): void => {
    tm = [tm[0], tm[1], tm[2], tm[3], tm[4] + n * size * 0.5 * tm[0],
      tm[5] + n * size * 0.5 * tm[1]];
  };
  const move = (tx: number, ty: number): void => {
    tlm = [tlm[0], tlm[1], tlm[2], tlm[3],
      tlm[4] + tx * tlm[0] + ty * tlm[2],
      tlm[5] + tx * tlm[1] + ty * tlm[3]];
    tm = tlm;
  };
  let prev: Tok[] = [];
  const num = (k: number): number => {
    const t = prev[prev.length - k];
    return t !== undefined && t.t === "num" ? t.v : 0;
  };
  for (const t of toks) {
    if (t.t !== "op") { prev.push(t); continue; }
    switch (t.v) {
      case "q": saved.push(ctm); break;
      case "Q": ctm = saved.pop() ?? ctm; break;
      case "cm": ctm = mul([num(6), num(5), num(4), num(3), num(2),
        num(1)], ctm); break;
      case "BT": tm = tlm = [1, 0, 0, 1, 0, 0]; break;
      case "Tf": size = num(1) || size; break;
      case "TL": lead = num(1); break;
      case "Td": move(num(2), num(1)); break;
      case "TD": lead = -num(1); move(num(2), num(1)); break;
      case "Tm": tm = tlm = [num(6), num(5), num(4), num(3), num(2),
        num(1)]; break;
      case "T*": move(0, -lead); break;
      case "Tj": {
        const s = prev[prev.length - 1];
        if (s !== undefined && s.t === "str") show(s.v);
        break;
      }
      case "'":
      case "\"": {
        move(0, -lead);
        const s = prev[prev.length - 1];
        if (s !== undefined && s.t === "str") show(s.v);
        break;
      }
      case "TJ": {
        const a = prev[prev.length - 1];
        if (a !== undefined && a.t === "arr") {
          let text = "";
          for (const e of a.v) {
            if (e.t === "str") text += e.v;
            else if (e.t === "num" && e.v < -250) text += " ";
          }
          show(text);
        }
        break;
      }
      default: break;
    }
    prev = [];
  }
  return runs;
}

async function decode(o: Obj, inflate: Inflate, room: number)
  : Promise<string | null> {
  if (o.data === null) return null;
  const f = /\/Filter\s*(\[[^\]]*\]|\/\w+)/.exec(o.dict);
  if (f === null) return latin1(o.data);
  const names = [...f[1]!.matchAll(/\/(\w+)/g)].map((x) => x[1]!);
  if (names.length === 1 && (names[0] === "FlateDecode" ||
    names[0] === "Fl")) {
    if (/\/DecodeParms/.test(o.dict) &&
      /\/Predictor\s+(1[0-5])/.test(o.dict)) return null;
    return latin1(await inflate(o.data, "deflate",
      Math.max(0, Math.min(room, 2_000_000))));
  }
  return null;
}

export async function readPdf(bytes: Uint8Array,
  inflate: Inflate = browserInflate): Promise<PdfRead> {
  if (bytes.length === 0) return fail("empty", "The file is empty.");
  if (bytes.length > MAX_BYTES) return fail("too-big",
    "The file is larger than 12 MB.");
  const src = latin1(bytes);
  if (!/%PDF-/.test(src.slice(0, 1024))) return fail("not-a-pdf",
    "This is not a PDF file.");
  if (/\/Encrypt\b/.test(src)) return fail("encrypted",
    "The file is encrypted.");
  const objs = parseObjects(bytes, src);
  const byNum = new Map(objs.map((o) => [o.num, o]));
  const composite = /\/Subtype\s*\/Type0|\/Identity-H/.test(src);
  const simple = /\/Subtype\s*\/(?:Type1|TrueType)/.test(src);
  if (composite && !simple) return fail("unsupported",
    "The text uses a font with no readable text map.");

  const notes: string[] = [];
  const pageObjs = objs.filter((o) => /\/Type\s*\/Page\b(?!s)/.test(o.dict));
  const fallbackBox = [0, 0, 595.28, 841.89];
  let pageSpecs: { box: number[]; streams: Obj[] }[] = [];
  const cache = new Map<number, string | null>();
  let decoded = 0;
  const text = async (o: Obj): Promise<string | null> => {
    if (!cache.has(o.num)) {
      if (cache.size >= MAX_STREAMS) throw new Budget();
      let t: string | null = null;
      try {
        t = await decode(o, inflate, MAX_TOTAL_DECODED - decoded);
      } catch { t = null; }
      decoded += t === null ? 0 : t.length;
      if (decoded > MAX_TOTAL_DECODED) throw new Budget();
      cache.set(o.num, t);
    }
    return cache.get(o.num) ?? null;
  };
  try {
    return await readPages();
  } catch (e) {
    if (e instanceof Budget) return fail("too-big", "The file is too " +
      "large or too complex to read.");
    throw e;
  }
  async function readPages(): Promise<PdfRead> {

  if (pageObjs.length > MAX_PAGES) return fail("too-big",
    `The file has more than ${MAX_PAGES} pages.`);
  if (pageObjs.length > 0) {
    // Page order from the page tree, else the file's order.
    const order: number[] = [];
    const seen = new Set<number>();
    let calls = 0;
    const walk = (n: number, depth: number): void => {
      if (seen.has(n) || order.length > MAX_PAGES) return;
      seen.add(n);
      if (++calls > MAX_WALK) throw new Budget();
      const o = byNum.get(n);
      if (o === undefined || depth > 12) return;
      if (/\/Type\s*\/Page\b(?!s)/.test(o.dict)) { order.push(n); return; }
      const kids = /\/Kids\s*\[([^\]]*)\]/.exec(o.dict);
      if (kids !== null) refs(kids[1]!).forEach((k) => walk(k, depth + 1));
    };
    const root = objs.find((o) => /\/Type\s*\/Pages\b/.test(o.dict) &&
      !/\/Parent\b/.test(o.dict));
    if (root !== undefined) walk(root.num, 0);
    const ids = order.length === pageObjs.length ? order
      : pageObjs.map((o) => o.num);
    const rootBox = root === undefined ? fallbackBox
      : mediaBox(root.dict, fallbackBox);
    pageSpecs = ids.map((n) => {
      const p = byNum.get(n)!;
      const c = /\/Contents\s*(\[[^\]]*\]|\d+\s+\d+\s+R)/.exec(p.dict);
      const streams = c === null ? [] : [...new Set(refs(c[1]!))]
        .slice(0, MAX_STREAMS_PER_PAGE).map((r) => byNum.get(r))
        .filter((x): x is Obj => x !== undefined);
      return { box: mediaBox(p.dict, rootBox), streams };
    });
  } else {
    // Page dicts may sit in a compressed object stream: treat every
    // stream that holds text operators as a page.
    notes.push("The page tree could not be read; each text stream is " +
      "shown as one page.");
    for (const o of objs) {
      if (o.data === null || rx([
          "\\/Subtype\\s*\\/(?:Image|Form)|\\/Type\\s*\\/(?:XRef|ObjS",
          "tm|Metadata)|\\/Length1|\\/FontFile"], "")
        .test(o.dict)) continue;
      const t = await text(o);
      if (t !== null && /\bBT\b/.test(t) && /\bET\b/.test(t)) {
        pageSpecs.push({ box: fallbackBox, streams: [o] });
        if (pageSpecs.length > MAX_PAGES) return fail("too-big",
          `The file has more than ${MAX_PAGES} pages.`);
      }
    }
  }
  if (pageSpecs.length > MAX_PAGES) return fail("too-big",
    `The file has more than ${MAX_PAGES} pages.`);

  const pages: RawPage[] = [];
  const sawImage = /\/Subtype\s*\/Image/.test(src);
  for (const sp of pageSpecs) {
    let content = "";
    for (const st of sp.streams) {
      const t = await text(st);
      if (t === null && st.data !== null) {
        return fail("unsupported", "The page content uses a stream " +
          "format the demo reader does not read.");
      }
      content += `${t ?? ""}\n`;
    }
    const w = sp.box[2]! - sp.box[0]!, h = sp.box[3]! - sp.box[1]!;
    pages.push({ width: w, height: h, runs: interpret(content, sp.box) });
  }
  if (pages.some((p) => p.runs.length > 5000)) return fail("too-big",
    "A page holds too many pieces of text.");
  for (const p of pages) for (const r of p.runs) r.text = r.text.slice(0, 400);
  const runs = pages.flatMap((p) => p.runs);
  const chars = runs.flatMap((r) => [...r.text]);
  if (chars.length === 0) {
    return sawImage ? fail("image", "The file holds pictures and no " +
      "text, like a scan.") : fail("no-text", "The file holds no text " +
      "the reader can find.");
  }
  const good = chars.filter((c) => PRINTABLE.test(c) ||
    /[؀-ۿ]/.test(c)).length;
  if (good / chars.length < 0.85) return fail("unsupported",
    "The text is not stored as readable characters.");
  return { ok: true, pages, notes };
  }
}
