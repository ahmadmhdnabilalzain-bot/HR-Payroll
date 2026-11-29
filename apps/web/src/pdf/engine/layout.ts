import { AS_OF, letterCodeOf } from "@payroll/demo-data";
import { formatDate, formatMoney, formatSignedMoney } from "../../i18n/format";
import { maskMoney, MONEY_MASK } from "../../ui/mask";
import type {
  PdfAlign, PdfCell, PdfDoc, PdfKind, PdfSection, PdfSigner, PdfTable,
} from "../types";
import { LETTERHEAD } from "../letterhead";
import type { Lang } from "../../i18n/types";
import { writeFonts } from "./arabic/embed";
import type { ArabicFonts } from "./arabic/fonts";
import { loadedArabicFonts } from "./arabic/registry";
import { ArabicTypo } from "./arabic/typo";
import {
  literal, widthOf as latinWidth, wrap as latinWrap, type Face,
} from "./encode";
import { pdfMode } from "./mode";
import { WORDS, type FileWords } from "./words";
import { num, writePdf, type PageOut } from "./writer";

/**
 * A PdfDoc laid out on A4 pages: the letterhead, the title block,
 * the sections (paragraphs, label and value lines, tables that run
 * over pages with their header row repeated), the signers, and on
 * every page the footer with "Page n of N" (written once all pages
 * are known). Ink and greys only.
 */


const A4: [number, number] = [595.28, 841.89];
const MARGIN = 56.69; // 20 mm
const INK = 0.08;
const GREY = 0.42;
const RULE = 0.8;

/**
 * The Arabic typesetter of the file being built, or null: the English
 * writer, untouched. Set for the length of one `buildPdfBytes` call.
 */
let typo: ArabicTypo | null = null;

const widthOf = (t: string, size: number, face: Face): number =>
  typo === null ? latinWidth(t, size, face) : typo.width(t, size, face);

const wrap = (t: string, size: number, face: Face, max: number)
  : string[] => typo === null ? latinWrap(t, size, face, max)
  : typo.wrap(t, size, face, max);

const PREFIX: Record<PdfKind, string> = { report: "RPT", letter: "LTR",
  payslip: "PSL", statement: "STM", list: "LST" };

function fnv(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

/** "RPT-2026-1027-417": kind, the date, three digits from the title. */
export function referenceOf(kind: PdfKind, title: string, on: string)
  : string {
  const [y = "2026", m = "10", d = "27"] = on.split("-");
  const n = String((fnv(`${kind}|${title}`) % 999) + 1).padStart(3, "0");
  return `${PREFIX[kind]}-${y}-${m}${d}-${n}`;
}

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const dateText = (s: string, lang: Lang): string =>
  ISO.test(s) ? formatDate(s, lang) : s;

/** One cell as the file prints it, masked when amounts are hidden. */
export function cellText(c: PdfCell, hide: boolean, money = false,
  lang: Lang = "en"): string {
  const blank = c === "" || c === "-";
  // A pay column is masked by where it is, not by what it reads as.
  if (hide && money && !blank) return MONEY_MASK;
  if (typeof c === "number") return c.toLocaleString("en-US");
  if (typeof c === "string") {
    if (blank) return "–";
    return hide ? maskMoney(c) : c;
  }
  if (hide) return MONEY_MASK;
  return c.signed === true ? formatSignedMoney(c.fils, lang)
    : formatMoney(c.fils, lang);
}

interface Run {
  x: number; y: number; text: string; size: number; face: Face;
  gray: number;
  /** A brand colour (letterhead only); the grey is used when left out. */
  rgb?: readonly [number, number, number];
}

const colour = (rgb: readonly [number, number, number]): string =>
  rgb.map(num).join(" ");

class Page {
  ops: string[] = [];
  /** Drawing in a turned frame (the stamp): no mirroring inside. */
  local = false;
  constructor(readonly w: number, readonly h: number,
    readonly rtl = false) {}
  /** x on the page: mirrored across it on a right-to-left page. */
  private mx(x: number): number {
    return this.rtl && !this.local ? this.w - x : x;
  }
  /** Left edge of a box that runs from x to x + width as designed. */
  boxX(x: number, width: number): number {
    return this.rtl && !this.local ? this.w - x - width : x;
  }
  private fill(r: Run): string {
    return r.rgb === undefined ? `${num(r.gray)} g`
      : `${colour(r.rgb)} rg`;
  }
  /** Text starting at x (on a right-to-left page, ending there). */
  text(r: Run): void {
    if (r.text === "") return;
    if (typo !== null) {
      const flip = this.rtl && !this.local;
      this.ops.push(typo.show({ text: r.text, size: r.size, weight: r.face,
        fill: this.fill(r), x: this.mx(r.x), y: r.y,
        edge: flip ? "right" : "left" }));
      return;
    }
    this.ops.push(`BT /${r.face === "bold" ? "F2" : "F1"} ${num(r.size)} ` +
      `Tf ${this.fill(r)} 1 0 0 1 ${num(r.x)} ${num(r.y)} Tm ` +
      `${literal(r.text)} Tj ET`);
  }
  /** Text ending at x (on a right-to-left page, starting there). */
  textEnd(r: Run): void {
    if (typo !== null) {
      if (r.text === "") return;
      const flip = this.rtl && !this.local;
      this.ops.push(typo.show({ text: r.text, size: r.size, weight: r.face,
        fill: this.fill(r), x: this.mx(r.x), y: r.y,
        edge: flip ? "left" : "right" }));
      return;
    }
    this.text({ ...r, x: r.x - widthOf(r.text, r.size, r.face) });
  }
  line(x1: number, y1: number, x2: number, y2: number, w: number,
    gray: number): void {
    this.ops.push(`${num(gray)} G ${num(w)} w ${num(this.mx(x1))} ` +
      `${num(y1)} m ${num(this.mx(x2))} ${num(y2)} l S`);
  }
  lineRgb(x1: number, y1: number, x2: number, y2: number, w: number,
    rgb: readonly [number, number, number]): void {
    this.ops.push(`${colour(rgb)} RG ${num(w)} w ${num(this.mx(x1))} ` +
      `${num(y1)} m ${num(this.mx(x2))} ${num(y2)} l S`);
  }
  rect(x: number, y: number, w: number, h: number, gray: number): void {
    this.ops.push(`${num(gray)} g ${num(this.boxX(x, w))} ${num(y)} ` +
      `${num(w)} ${num(h)} re f`);
  }
  raw(op: string): void {
    this.ops.push(op);
  }
}

/** The mark: an ink tile with a paper "Z" cut through it. */
function logo(p: Page, x: number, y: number, s: number): void {
  p.rect(x, y, s, s, INK);
  // The "Z" is drawn, never flipped: it follows the tile's own corner.
  const lx = p.boxX(x, s);
  const i = s * 0.24;
  p.raw(`1 G ${num(s * 0.11)} w 0 J 0 j ${num(lx + i)} ${num(y + s - i)} m ` +
    `${num(lx + s - i)} ${num(y + s - i)} l ${num(lx + i)} ${num(y + i)} l ` +
    `${num(lx + s - i)} ${num(y + i)} l S`);
}

/**
 * The two big lines of the stamp. A demo tenant's stamp says it is a
 * demo, never the client's name: a round stamp and a pen signature
 * under a real company's name could pass as genuine. Others take
 * their own name, split before "Demo" when it has one, so the demo
 * company's stamp reads as it always did.
 */
function stampWords(): [string, string] {
  if (LETTERHEAD.demoMark !== null) return ["DEMO", "SAMPLE DATA"];
  const w = LETTERHEAD.name.toUpperCase().split(/\s+/);
  const cut = w.length > 2 && w[w.length - 2] === "DEMO" ? 2 : 1;
  return [w.slice(0, w.length - cut).join(" "), w.slice(-cut).join(" ")];
}

/** A round company stamp, turned a little, in a soft ink. */
function stamp(p: Page, cx: number, cy: number, on: string,
  hr: string): void {
  // On a right-to-left page the stamp sits at the mirrored place and is
  // drawn in its own turned frame, so its words are not flipped.
  const at = p.boxX(cx, 0);
  const flipped = p.local;
  p.local = true;
  const a = (-9 * Math.PI) / 180;
  const c = Math.cos(a);
  const s = Math.sin(a);
  const k = 0.5523;
  const circle = (r: number): string => `${num(r)} 0 m ` +
    `${num(r)} ${num(r * k)} ${num(r * k)} ${num(r)} 0 ${num(r)} c ` +
    `${num(-r * k)} ${num(r)} ${num(-r)} ${num(r * k)} ${num(-r)} 0 c ` +
    `${num(-r)} ${num(-r * k)} ${num(-r * k)} ${num(-r)} 0 ${num(-r)} c ` +
    `${num(r * k)} ${num(-r)} ${num(r)} ${num(-r * k)} ${num(r)} 0 c S`;
  const ink = 0.3;
  p.raw(`q ${num(c)} ${num(s)} ${num(-s)} ${num(c)} ${num(at)} ${num(cy)} ` +
    `cm ${ink} G 1.6 w ${circle(36)} 0.6 w ${circle(31)}`);
  // A name line wider than the inner ring (about 50 points at this
  // height) is set smaller to fit. The shipped lines already fit and
  // keep their size, and the two small lines are never touched.
  const mid = (t: string, y: number, size: number, face: Face): void => {
    const fit = size < 8 ? size
      : Math.min(size, size * 50 / widthOf(t, size, face));
    p.text({ x: -widthOf(t, fit, face) / 2, y, text: t, size: fit, face,
      gray: ink });
  };
  const [top, bottom] = stampWords();
  mid(top, 11, 8, "bold");
  mid(bottom, 2, 8, "bold");
  p.line(-22, -3, 22, -3, 0.5, ink);
  mid(hr, -11, 5, "bold");
  mid(on.toUpperCase(), -19, 4.6, "regular");
  p.raw("Q");
  p.local = flipped;
}

/** A short pen line, the same for the same name. */
function signature(p: Page, x: number, y: number, name: string): void {
  let h = fnv(name);
  const pts: string[] = [`${num(x)} ${num(y)} m`];
  let at = x;
  for (let i = 0; i < 5; i++) {
    const dx = 14 + (h % 9);
    const up = 6 + ((h >>> 4) % 10);
    h = Math.imul(h ^ (h >>> 7), 2654435761) >>> 0;
    pts.push(`${num(at + dx * 0.3)} ${num(y + up)} ${num(at + dx * 0.7)} ` +
      `${num(y - up * 0.6)} ${num(at + dx)} ${num(y + (i % 2) * 3)} c`);
    at += dx;
  }
  const pen = `${INK} G 1.1 w 1 J 1 j ${pts.join(" ")} S 0 J 0 j`;
  // Mirrored as a drawing on a right-to-left page (it has no text).
  p.raw(p.rtl && !p.local ? `q -1 0 0 1 ${num(p.w)} 0 cm ${pen} Q` : pen);
}

interface Ctx {
  doc: PdfDoc;
  hide: boolean;
  reference: string;
  code: string;
  generated: string;
  pages: Page[];
  page: Page;
  /** The page is mirrored and text reads right to left. */
  rtl: boolean;
  /** The language of the file's own words and dates. */
  lang: Lang;
  words: FileWords;
  y: number;
  left: number;
  width: number;
  bottom: number;
}

const s = (c: Ctx, t: string): string => c.hide ? maskMoney(t) : t;

/** "Demo, sample data", as real text, when the tenant is a demo. */
function demoMarkLine(c: Ctx, y: number, size: number): void {
  const m = LETTERHEAD.demoMark;
  if (m !== null) {
    c.page.textEnd({ x: c.left + c.width, y, text: c.words.demoLead + m,
      size, face: "bold", gray: INK });
  }
}

/** The name on the paper: in Arabic, the Arabic name when there is one. */
const nameOf = (c: Ctx): string => c.rtl
  ? LETTERHEAD.nameAr ?? LETTERHEAD.name : LETTERHEAD.name;

function letterhead(c: Ctx): void {
  const p = c.page;
  const top = p.h - MARGIN;
  const right = c.left + c.width;
  const brand = LETTERHEAD.brand;
  if (brand === null) {
    logo(p, c.left, top - 30, 30);
    p.text({ x: c.left + 40, y: top - 13, text: nameOf(c), size: 15,
      face: "bold", gray: INK });
    p.text({ x: c.left + 40, y: top - 26, text: LETTERHEAD.tagline,
      size: 8, face: "regular", gray: GREY });
  } else {
    // The name as a wordmark in the brand colour (the logo slot is
    // empty, or its image cannot be drawn yet: see brandAssets.ts).
    p.text({ x: c.left, y: top - 14, text: nameOf(c), size: 17,
      face: "bold", gray: INK, rgb: brand });
    p.text({ x: c.left, y: top - 27, text: LETTERHEAD.tagline,
      size: 8, face: "regular", gray: GREY });
  }
  LETTERHEAD.address.forEach((line, i) => p.textEnd({ x: right,
    y: top - 5 - i * 9.5, text: line, size: 7.5, face: "regular",
    gray: GREY }));
  if (brand === null) {
    p.line(c.left, top - 44, right, top - 44, 0.6, RULE * 0.9);
  } else p.lineRgb(c.left, top - 44, right, top - 44, 1, brand);
  demoMarkLine(c, top - 56, 8);
  c.y = top - 66;
}

function runningHead(c: Ctx): void {
  const p = c.page;
  const top = p.h - MARGIN;
  const right = c.left + c.width;
  const brand = LETTERHEAD.brand;
  if (brand === null) {
    logo(p, c.left, top - 12, 12);
    p.text({ x: c.left + 18, y: top - 9, text: nameOf(c), size: 9,
      face: "bold", gray: INK });
  } else {
    p.text({ x: c.left, y: top - 9, text: nameOf(c), size: 9,
      face: "bold", gray: INK, rgb: brand });
  }
  p.textEnd({ x: right, y: top - 9, text: s(c, c.doc.title), size: 8,
    face: "regular", gray: GREY });
  p.line(c.left, top - 18, right, top - 18, 0.5, RULE);
  demoMarkLine(c, top - 29, 7);
  c.y = top - 38;
}

function newPage(c: Ctx): void {
  const [w, h] = c.doc.landscape === true ? [A4[1], A4[0]] : A4;
  c.page = new Page(w, h, c.rtl);
  c.pages.push(c.page);
  if (c.pages.length === 1) letterhead(c);
  else runningHead(c);
}

/** Room for `h` points, or a new page. */
function need(c: Ctx, h: number): void {
  if (c.y - h < c.bottom) newPage(c);
}

function para(c: Ctx, text: string, o: { size?: number; face?: Face;
  gray?: number; lead?: number; x?: number; width?: number } = {}): void {
  const size = o.size ?? 9.5;
  const lead = o.lead ?? size * 1.45;
  const x = o.x ?? c.left;
  for (const line of wrap(s(c, text), size, o.face ?? "regular",
    o.width ?? c.width)) {
    need(c, lead);
    c.y -= lead;
    c.page.text({ x, y: c.y + lead * 0.28, text: line, size,
      face: o.face ?? "regular", gray: o.gray ?? INK });
  }
}

/** Label over value, in a grid of three. */
function facts(c: Ctx, items: [string, string][]): void {
  const cols = 3;
  const w = c.width / cols;
  for (let i = 0; i < items.length; i += cols) {
    need(c, 30);
    items.slice(i, i + cols).forEach(([label, value], j) => {
      const x = c.left + j * w;
      c.page.text({ x, y: c.y - 9, text: label, size: 7.5, face: "regular",
        gray: GREY });
      const v = wrap(value, 9.5, "bold", w - 10)[0] ?? "";
      c.page.text({ x, y: c.y - 22, text: v, size: 9.5, face: "bold",
        gray: INK });
    });
    c.y -= 30;
  }
}

function titleBlock(c: Ctx): void {
  const d = c.doc;
  c.page.text({ x: c.left, y: c.y, text: c.words.kind[d.kind].toUpperCase(),
    size: 7.5, face: "bold", gray: GREY });
  c.y -= 6;
  para(c, d.title, { size: 18, face: "bold", lead: 23 });
  if (d.subtitle !== undefined && d.subtitle !== "") {
    c.y -= 2;
    para(c, d.subtitle, { size: 10, gray: GREY, lead: 14 });
  }
  c.y -= 10;
  const meta: [string, string][] = [[c.words.reference, c.reference],
    [c.words.generated, c.generated], [c.words.verification, c.code],
    ...(d.meta ?? []).map(([l, v]): [string, string] =>
      [s(c, l), cellText(v, c.hide, false, c.lang)])];
  facts(c, meta);
  c.y -= 4;
  c.page.line(c.left, c.y, c.left + c.width, c.y, 0.5, RULE);
  c.y -= 8;
}

function letterBlock(c: Ctx): void {
  const d = c.doc;
  const right = c.left + c.width;
  c.page.textEnd({ x: right, y: c.y, text: c.generated, size: 9.5,
    face: "regular", gray: INK });
  c.page.text({ x: c.left, y: c.y, text: `${c.words.ref} ${c.reference}`,
    size: 9.5, face: "regular", gray: GREY });
  c.y -= 10;
  if (d.to !== undefined && d.to.length > 0) {
    c.y -= 8;
    d.to.forEach((line, i) => para(c, line, { face: i === 0 ? "bold"
      : "regular" }));
  }
  for (const [label, v] of d.meta ?? []) {
    para(c, `${label}: ${cellText(v, c.hide, false, c.lang)}`,
      { gray: GREY });
  }
  c.y -= 14;
  para(c, d.title, { size: 12.5, face: "bold", lead: 17 });
  if (d.subtitle !== undefined && d.subtitle !== "") {
    para(c, d.subtitle, { gray: GREY });
  }
  c.y -= 6;
}

function heading(c: Ctx, text: string): void {
  need(c, 54);
  c.y -= 14;
  para(c, text, { size: 11, face: "bold", lead: 15 });
  c.y -= 4;
}

function kvs(c: Ctx, items: [string, PdfCell][]): void {
  const right = c.left + c.width;
  for (const [label, v] of items) {
    const value = cellText(v, c.hide, false, c.lang);
    const vw = Math.min(widthOf(value, 9.5, "regular"), c.width * 0.55);
    const lines = wrap(s(c, label), 9.5, "regular", c.width - vw - 16);
    const h = lines.length * 13 + 7;
    need(c, h);
    lines.forEach((l, i) => c.page.text({ x: c.left, y: c.y - 13 - i * 13,
      text: l, size: 9.5, face: "regular", gray: GREY }));
    const vl = wrap(value, 9.5, "regular", c.width * 0.55)[0] ?? "";
    c.page.textEnd({ x: right, y: c.y - 13, text: vl, size: 9.5,
      face: typeof v === "object" ? "bold" : "regular", gray: INK });
    c.y -= h;
    c.page.line(c.left, c.y, right, c.y, 0.4, RULE + 0.07);
  }
}

const isFigure = (x: PdfCell): boolean => typeof x !== "string";

/** Column widths: each column at least its longest word, figures at
 * their width; what is left goes to the columns that would wrap. */
function widths(t: PdfTable, align: PdfAlign[], texts: string[][],
  total: number): number[] {
  const n = t.columns.length;
  const longest = (s: string, size: number, face: Face): number =>
    Math.max(0, ...s.split(/ +/).map((w) => widthOf(w, size, face)));
  const nat = t.columns.map((h, j) => Math.max(
    widthOf(h, 7.5, "bold"),
    ...texts.map((r) => widthOf(r[j] ?? "", 8.5, "regular") + 0.5),
  ) + 12);
  const min = t.columns.map((h, j) => align[j] === "end" ? nat[j]!
    : Math.min(nat[j]!, Math.max(longest(h, 7.5, "bold"),
      ...texts.map((r) => longest(r[j] ?? "", 8.5, "regular"))) + 12));
  const sum = nat.reduce((a, b) => a + b, 0);
  if (sum <= total) {
    const firstText = align.findIndex((a) => a === "start");
    const k = firstText < 0 ? n - 1 : firstText;
    return nat.map((w, j) => j === k ? w + (total - sum) : w);
  }
  const floor = min.reduce((a, b) => a + b, 0);
  if (floor >= total) return min.map((w) => (w * total) / floor);
  const give = nat.reduce((a, w, j) => a + (w - min[j]!), 0);
  return min.map((m, j) => m + ((nat[j]! - m) * (total - floor)) / give);
}

function table(c: Ctx, t: PdfTable): void {
  const n = t.columns.length;
  const all = [...t.rows, ...(t.total === undefined ? [] : [t.total])];
  const align: PdfAlign[] = t.columns.map((_, j) => t.align?.[j] ??
    (all.some((r) => r[j] !== undefined && isFigure(r[j]!)) ? "end"
      : "start"));
  const texts = all.map((r) => t.columns.map((_, j) =>
    cellText(r[j] ?? "", c.hide, t.money?.includes(j) === true,
      c.lang)));
  const ws = widths(t, align, texts, c.width);
  const pad = 6;
  const draw = (cells: string[], size: number, face: Face)
    : { lines: string[][]; h: number } => {
    const lines = cells.map((v, j) => wrap(v, size, face,
      Math.max(10, (ws[j] ?? 40) - pad * 2)));
    const h = Math.max(...lines.map((l) => l.length)) * (size + 3) + 9;
    return { lines, h };
  };
  const put = (lines: string[][], size: number, face: Face,
    gray: number): void => {
    let x = c.left;
    lines.forEach((ls, j) => {
      const w = ws[j] ?? 40;
      ls.forEach((l, i) => {
        const y = c.y - 6 - size - i * (size + 3) + 1;
        if (align[j] === "end") {
          c.page.textEnd({ x: x + w - pad, y, text: l, size, face, gray });
        } else c.page.text({ x: x + pad, y, text: l, size, face, gray });
      });
      x += w;
    });
  };
  const head = (): void => {
    const hd = draw(t.columns.map((h) => s(c, h)), 7.5, "bold");
    c.page.rect(c.left, c.y - hd.h, c.width, hd.h, 0.93);
    put(hd.lines, 7.5, "bold", 0.2);
    c.y -= hd.h;
  };
  const headH = draw(t.columns, 7.5, "bold").h;
  need(c, headH + 24);
  head();
  texts.forEach((cells, i) => {
    const isTotal = t.total !== undefined && i === texts.length - 1;
    const face: Face = isTotal ? "bold" : "regular";
    const row = draw(cells.slice(0, n), 8.5, face);
    if (c.y - row.h < c.bottom) {
      newPage(c);
      head();
    }
    if (isTotal) {
      c.page.line(c.left, c.y, c.left + c.width, c.y, 1.2, INK);
    }
    put(row.lines, 8.5, face, INK);
    c.y -= row.h;
    if (!isTotal) {
      c.page.line(c.left, c.y, c.left + c.width, c.y, 0.4, RULE + 0.06);
    }
  });
  c.y -= 4;
}

function section(c: Ctx, x: PdfSection): void {
  if (x.heading !== undefined && x.heading !== "") heading(c, x.heading);
  for (const t of x.paragraphs ?? []) {
    para(c, t);
    c.y -= 5;
  }
  if (x.kvs !== undefined && x.kvs.length > 0) kvs(c, x.kvs);
  if (x.table !== undefined) {
    if (x.kvs !== undefined || (x.paragraphs?.length ?? 0) > 0) c.y -= 6;
    table(c, x.table);
  }
}

function signers(c: Ctx, list: PdfSigner[]): void {
  const colW = c.width / 2;
  for (let i = 0; i < list.length; i += 2) {
    need(c, 118);
    c.y -= 18;
    const top = c.y;
    list.slice(i, i + 2).forEach((sg, j) => {
      const x = c.left + j * colW;
      const on = dateText(sg.signedOn, c.lang);
      if (sg.stamp === true) {
        stamp(c.page, x + colW - 58, top - 40, on, c.words.hr);
      }
      signature(c.page, x + 4, top - 44, sg.name);
      c.page.line(x, top - 56, x + colW * 0.55, top - 56, 0.6, GREY);
      c.page.text({ x, y: top - 69, text: sg.name, size: 10, face: "bold",
        gray: INK });
      c.page.text({ x, y: top - 81, text: sg.role, size: 8.5,
        face: "regular", gray: GREY });
      c.page.text({ x, y: top - 92, text: `${c.words.signed} ${on}`, size: 8,
        face: "regular", gray: GREY });
    });
    c.y = top - 100;
  }
}

function footers(c: Ctx): void {
  const total = c.pages.length;
  c.pages.forEach((p, i) => {
    const right = c.left + c.width;
    const y = MARGIN - 14;
    p.line(c.left, MARGIN + 2, right, MARGIN + 2, 0.5, RULE);
    p.text({ x: c.left, y, text: LETTERHEAD.foot, size: 7.5, face: "bold",
      gray: GREY });
    const mid = `${c.reference}  ·  ${c.words.verification} ${c.code}`;
    p.text({ x: c.left + (c.width - widthOf(mid, 7.5, "regular")) / 2, y,
      text: mid, size: 7.5, face: "regular", gray: GREY });
    p.textEnd({ x: right, y, text: c.words.page(i + 1, total), size: 7.5,
      face: "regular", gray: GREY });
  });
}

/**
 * The whole file, as bytes. An Arabic file (or one with an Arabic
 * letter in it) needs the fonts loaded first: `buildPdf` in make.ts
 * does that, and a test passes them in.
 */
export function buildPdfBytes(doc: PdfDoc, fonts?: ArabicFonts)
  : Uint8Array {
  const mode = pdfMode(doc);
  if (mode === "en") return build(doc, null);
  const indic = mode === "rtl" && (doc.digits === undefined
    ? LETTERHEAD.arabicIndicDigits : doc.digits === "arabic-indic");
  typo = new ArabicTypo(fonts ?? loadedArabicFonts(), mode === "rtl",
    indic);
  try {
    return build(doc, typo);
  } finally {
    typo = null;
  }
}

function build(doc: PdfDoc, arabic: ArabicTypo | null): Uint8Array {
  const rtl = doc.lang === "ar" && arabic !== null;
  const lang: Lang = rtl ? "ar" : "en";
  const on = doc.generatedOn ?? AS_OF;
  const reference = doc.reference ?? referenceOf(doc.kind, doc.title, on);
  const [w, h] = doc.landscape === true ? [A4[1], A4[0]] : A4;
  const page = new Page(w, h, rtl);
  const c: Ctx = { doc, hide: doc.hideAmounts === true, reference,
    code: doc.verification ?? (doc.verifyOf === undefined
      ? letterCodeOf(reference, doc.kind)
      : letterCodeOf(doc.verifyOf.letterId, doc.verifyOf.employeeId)),
    generated: formatDate(on, lang), pages: [page], page, rtl, lang,
    words: WORDS[lang], y: 0,
    left: MARGIN, width: w - MARGIN * 2, bottom: MARGIN + 18 };
  letterhead(c);
  if (doc.kind === "letter") letterBlock(c);
  else titleBlock(c);
  doc.sections.forEach((x) => section(c, x));
  if (doc.signers !== undefined && doc.signers.length > 0) {
    signers(c, doc.signers);
  }
  footers(c);
  const pages: PageOut[] = c.pages.map((p) => ({ width: p.w, height: p.h,
    content: p.ops.join("\n") }));
  const meta = { title: c.hide ? maskMoney(doc.title) : doc.title,
    subject: `${c.words.kind[doc.kind]} ${reference}`, date: on };
  return writePdf(pages, meta, arabic === null ? undefined
    : (add) => writeFonts(arabic.usedFonts(), add));
}
