import { demoMark } from "../tenant/demoMark";
import { filsDecimal, guard, type Cell } from "./csv";

/**
 * A minimal .xlsx writer with no library: a stored (not compressed)
 * zip of the few OOXML parts a spreadsheet needs. Text is escaped and
 * guarded like the CSV, whole numbers and amounts are numbers (an
 * amount reads "AED 1,234.56"), the header row is bold and frozen,
 * column widths come from the content. No fills or colours.
 */

export type { Cell } from "./csv";

export interface Sheet {
  /** The tab name; made safe (31 characters, none of []:*?/\). */
  name: string;
  /** A bold line over the table (the document's title). */
  title?: string;
  /** A grey-free second line (period, scope). */
  subtitle?: string;
  header: readonly string[];
  rows: readonly (readonly Cell[])[];
  /** A sum row, bold. */
  total?: readonly Cell[];
  /**
   * Columns (by index) that hold pay figures: while amounts are
   * hidden every cell there is masked by its place, whatever it holds.
   */
  money?: readonly number[];
}

// Style ids, in the order styles.xml lists them.
const S_TEXT = 0;
const S_HEAD = 1;
const S_AMOUNT = 2;
const S_TITLE = 3;
const S_TOTAL_TEXT = 4;
const S_TOTAL_AMOUNT = 5;

const AMOUNT_FORMAT = '"AED" #,##0.00';
const MAX_WIDTH = 60;
const MIN_WIDTH = 8;

// ---- zip (method 0, "stored") ----------------------------------------

const CRC_TABLE = ((): Uint32Array => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

export function crc32(data: Uint8Array): number {
  let c = 0xffffffff;
  for (const b of data) c = CRC_TABLE[(c ^ b) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

interface Part {
  path: string;
  body: string;
}

const enc = new TextEncoder();

/** 1980-01-01 00:00, so the same sheet always gives the same bytes. */
const DOS_DATE = 0x21;

export function zipStored(parts: readonly Part[]): Uint8Array {
  const chunks: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  const u16 = (v: DataView, at: number, n: number): void =>
    v.setUint16(at, n, true);
  const u32 = (v: DataView, at: number, n: number): void =>
    v.setUint32(at, n, true);
  for (const p of parts) {
    const name = enc.encode(p.path);
    const data = enc.encode(p.body);
    const crc = crc32(data);
    const local = new Uint8Array(30 + name.length);
    const lv = new DataView(local.buffer);
    u32(lv, 0, 0x04034b50);
    u16(lv, 4, 20);
    u16(lv, 6, 0x0800); // names are UTF-8
    u16(lv, 8, 0);
    u16(lv, 10, 0);
    u16(lv, 12, DOS_DATE);
    u32(lv, 14, crc);
    u32(lv, 18, data.length);
    u32(lv, 22, data.length);
    u16(lv, 26, name.length);
    local.set(name, 30);
    const dir = new Uint8Array(46 + name.length);
    const dv = new DataView(dir.buffer);
    u32(dv, 0, 0x02014b50);
    u16(dv, 4, 20);
    u16(dv, 6, 20);
    u16(dv, 8, 0x0800);
    u16(dv, 10, 0);
    u16(dv, 12, 0);
    u16(dv, 14, DOS_DATE);
    u32(dv, 16, crc);
    u32(dv, 20, data.length);
    u32(dv, 24, data.length);
    u16(dv, 28, name.length);
    u32(dv, 42, offset);
    dir.set(name, 46);
    chunks.push(local, data);
    central.push(dir);
    offset += local.length + data.length;
  }
  const dirSize = central.reduce((n, c) => n + c.length, 0);
  const end = new Uint8Array(22);
  const ev = new DataView(end.buffer);
  u32(ev, 0, 0x06054b50);
  u16(ev, 8, parts.length);
  u16(ev, 10, parts.length);
  u32(ev, 12, dirSize);
  u32(ev, 16, offset);
  const all = [...chunks, ...central, end];
  const out = new Uint8Array(all.reduce((n, c) => n + c.length, 0));
  let at = 0;
  for (const c of all) {
    out.set(c, at);
    at += c.length;
  }
  return out;
}

// ---- text ------------------------------------------------------------

/** Characters XML 1.0 cannot carry (controls, lone surrogates). */
const ILLEGAL = new RegExp("[\\u0000-\\u0008\\u000b\\u000c\\u000e-\\u001f" +
  "\\ufffe\\uffff]|[\\ud800-\\udbff](?![\\udc00-\\udfff])|" +
  "(?<![\\ud800-\\udbff])[\\udc00-\\udfff]", "g");

export function xmlText(s: string): string {
  return s.replace(ILLEGAL, "").replace(/&/g, "&amp;")
    .replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** What a text cell holds: the screen's minus is a hyphen, formulas
 * are defused (the same rule as the CSV). */
export function sheetText(s: string): string {
  return guard(s.replace(/−/g, "-"));
}

/** A tab name a spreadsheet accepts: no []:*?/\, 31 characters. */
export function safeSheetName(name: string, taken: readonly string[] = [])
  : string {
  const base = (name.replace(/[[\]:*?/\\]/g, " ").replace(/\s+/g, " ")
    .trim().replace(/^'+|'+$/g, "").slice(0, 31).trim()) || "Sheet";
  const used = new Set(taken.map((x) => x.toLowerCase()));
  let out = base;
  for (let n = 2; used.has(out.toLowerCase()); n++) {
    const tail = ` ${n}`;
    out = base.slice(0, 31 - tail.length).trim() + tail;
  }
  return out;
}

export function columnName(i: number): string {
  let n = i + 1;
  let s = "";
  while (n > 0) {
    const r = (n - 1) % 26;
    s = String.fromCharCode(65 + r) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

// ---- sheet xml -------------------------------------------------------

function widthOf(c: Cell): number {
  if (typeof c === "number") return String(c).length;
  if (typeof c === "string") {
    return Math.max(...sheetText(c).split(/\r?\n/).map((l) => l.length));
  }
  return filsDecimal(c.fils).length + 6; // "AED " and the separators
}

function cellXml(ref: string, c: Cell, total: boolean): string {
  const text = total ? S_TOTAL_TEXT : S_TEXT;
  if (typeof c === "number") {
    return Number.isFinite(c)
      ? `<c r="${ref}"${total ? ` s="${S_TOTAL_TEXT}"` : ""}>` +
        `<v>${c}</v></c>`
      : inline(ref, String(c), text);
  }
  if (typeof c === "string") return inline(ref, sheetText(c), text);
  return `<c r="${ref}" s="${total ? S_TOTAL_AMOUNT : S_AMOUNT}">` +
    `<v>${filsDecimal(c.fils)}</v></c>`;
}

function inline(ref: string, s: string, style: number): string {
  if (s === "") return "";
  const st = style === S_TEXT ? "" : ` s="${style}"`;
  return `<c r="${ref}"${st} t="inlineStr"><is>` +
    `<t xml:space="preserve">${xmlText(s)}</t></is></c>`;
}

function rowXml(n: number, cells: readonly string[]): string {
  return `<row r="${n}">${cells.join("")}</row>`;
}

function sheetXml(sh: Sheet): string {
  const cols = Math.max(sh.header.length, ...sh.rows.map((r) => r.length),
    sh.total?.length ?? 0, 1);
  const widths = Array.from({ length: cols }, (_, j) => {
    const all: Cell[] = [sh.header[j] ?? "", ...sh.rows.map((r) =>
      r[j] ?? ""), sh.total?.[j] ?? ""];
    const w = Math.max(...all.map(widthOf)) + 2;
    return Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, w));
  });
  const rows: string[] = [];
  let n = 0;
  const line = (cells: string[]): void => {
    n += 1;
    rows.push(rowXml(n, cells));
  };
  const mark = demoMark();
  if (mark !== null) line([inline("A" + (n + 1), mark, S_TEXT)]);
  if (sh.title !== undefined) {
    line([inline("A" + (n + 1), sh.title, S_TITLE)]);
  }
  if (sh.subtitle !== undefined) {
    line([inline("A" + (n + 1), sh.subtitle, S_TEXT)]);
  }
  if (n > 0) n += 1; // one empty row before the table
  const headRow = n + 1;
  line(sh.header.map((h, j) => inline(columnName(j) + (n + 1), h,
    S_HEAD)));
  for (const r of sh.rows) {
    const at = n + 1;
    line(r.map((c, j) => cellXml(columnName(j) + at, c, false)));
  }
  if (sh.total !== undefined) {
    const at = n + 1;
    line(sh.total.map((c, j) => cellXml(columnName(j) + at, c, true)));
  }
  const pane = `<pane ySplit="${headRow}" topLeftCell="A${headRow + 1}" ` +
    `activePane="bottomLeft" state="frozen"/>` +
    `<selection pane="bottomLeft" activeCell="A${headRow + 1}" ` +
    `sqref="A${headRow + 1}"/>`;
  const colXml = widths.map((w, j) => `<col min="${j + 1}" max="${j + 1}" ` +
    `width="${w}" customWidth="1"/>`).join("");
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/' +
    '2006/main"><sheetViews><sheetView workbookViewId="0">' +
    `${pane}</sheetView></sheetViews>` +
    '<sheetFormatPr defaultRowHeight="15"/>' +
    `<cols>${colXml}</cols><sheetData>${rows.join("")}</sheetData>` +
    "</worksheet>";
}

// ---- fixed parts -----------------------------------------------------

const DECL = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const NS_MAIN = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const NS_REL = "http://schemas.openxmlformats.org/officeDocument/2006/" +
  "relationships";
const NS_PKG = "http://schemas.openxmlformats.org/package/2006/";

const STYLES = DECL + `<styleSheet xmlns="${NS_MAIN}">` +
  `<numFmts count="1"><numFmt numFmtId="164" ` +
  `formatCode="${xmlText(AMOUNT_FORMAT)}"/></numFmts>` +
  '<fonts count="3">' +
  '<font><sz val="11"/><name val="Calibri"/></font>' +
  '<font><b/><sz val="11"/><name val="Calibri"/></font>' +
  '<font><b/><sz val="14"/><name val="Calibri"/></font></fonts>' +
  '<fills count="2"><fill><patternFill patternType="none"/></fill>' +
  '<fill><patternFill patternType="gray125"/></fill></fills>' +
  '<borders count="3"><border><left/><right/><top/><bottom/><diagonal/>' +
  '</border><border><left/><right/><top/>' +
  '<bottom style="thin"><color auto="1"/></bottom><diagonal/></border>' +
  '<border><left/><right/><top style="thin"><color auto="1"/></top>' +
  '<bottom/><diagonal/></border></borders>' +
  '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" ' +
  'borderId="0"/></cellStyleXfs>' +
  '<cellXfs count="6">' +
  '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
  '<xf numFmtId="0" fontId="1" fillId="0" borderId="1" xfId="0" ' +
  'applyFont="1" applyBorder="1"/>' +
  '<xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" ' +
  'applyNumberFormat="1"/>' +
  '<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" ' +
  'applyFont="1"/>' +
  '<xf numFmtId="0" fontId="1" fillId="0" borderId="2" xfId="0" ' +
  'applyFont="1" applyBorder="1"/>' +
  '<xf numFmtId="164" fontId="1" fillId="0" borderId="2" xfId="0" ' +
  'applyNumberFormat="1" applyFont="1" applyBorder="1"/>' +
  '</cellXfs><cellStyles count="1"><cellStyle name="Normal" ' +
  'xfId="0" builtinId="0"/></cellStyles></styleSheet>';

/** The .xlsx file's bytes: one worksheet per `Sheet`. */
export function toXlsx(sheets: readonly Sheet[]): Uint8Array {
  const list = sheets.length > 0 ? sheets
    : [{ name: "Sheet", header: [], rows: [] } satisfies Sheet];
  const names: string[] = [];
  for (const s of list) names.push(safeSheetName(s.name, names));
  const n = list.length;
  const idx = Array.from({ length: n }, (_, i) => i + 1);
  const parts: Part[] = [
    { path: "[Content_Types].xml", body: DECL +
      `<Types xmlns="${NS_PKG}content-types">` +
      '<Default Extension="rels" ContentType="application/vnd.' +
      'openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/xl/workbook.xml" ContentType="application/' +
      'vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
      idx.map((i) => `<Override PartName="/xl/worksheets/sheet${i}.xml" ` +
        'ContentType="application/vnd.openxmlformats-officedocument.' +
        'spreadsheetml.worksheet+xml"/>').join("") +
      '<Override PartName="/xl/styles.xml" ContentType="application/' +
      'vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
      "</Types>" },
    { path: "_rels/.rels", body: DECL +
      `<Relationships xmlns="${NS_PKG}relationships"><Relationship ` +
      'Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/' +
      '2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
      "</Relationships>" },
    { path: "xl/workbook.xml", body: DECL +
      `<workbook xmlns="${NS_MAIN}" xmlns:r="${NS_REL}"><sheets>` +
      names.map((x, i) => `<sheet name="${xmlText(x)}" sheetId="${i + 1}" ` +
        `r:id="rId${i + 1}"/>`).join("") + "</sheets></workbook>" },
    { path: "xl/_rels/workbook.xml.rels", body: DECL +
      `<Relationships xmlns="${NS_PKG}relationships">` +
      idx.map((i) => `<Relationship Id="rId${i}" Type="${NS_REL}/` +
        `worksheet" Target="worksheets/sheet${i}.xml"/>`).join("") +
      `<Relationship Id="rId${n + 1}" Type="${NS_REL}/styles" ` +
      'Target="styles.xml"/></Relationships>' },
    ...list.map((s, i) => ({ path: `xl/worksheets/sheet${i + 1}.xml`,
      body: sheetXml(s) })),
    { path: "xl/styles.xml", body: STYLES },
  ];
  return zipStored(parts);
}

export const XLSX_TYPE = "application/vnd.openxmlformats-officedocument." +
  "spreadsheetml.sheet";
