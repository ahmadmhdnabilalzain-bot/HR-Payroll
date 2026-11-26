import { crc32, deflateRawSync } from "node:zlib";

export type XCell = string | number | { v: number; fmt: number } |
  { f: string; v: string };

export interface XlsxOpts {
  rows: XCell[][];
  sharedStrings?: boolean;
  date1904?: boolean;
  /** Extra or replacement parts by path (e.g. a hostile sheet). */
  extra?: Record<string, string>;
  /** Store entries uncompressed (method 0). */
  stored?: boolean;
}

const enc = new TextEncoder();
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

function u16(n: number) {
  return [n & 0xff, (n >> 8) & 0xff];
}
function u32(n: number) {
  return [n & 0xff, (n >> 8) & 0xff, (n >> 16) & 0xff, (n >>> 24) & 0xff];
}

/** A zip of the given parts (deflate unless `stored`). */
export function buildZip(parts: Record<string, Uint8Array>,
  stored = false): Uint8Array {
  const chunks: number[] = [];
  const central: number[] = [];
  for (const [name, data] of Object.entries(parts)) {
    const n = enc.encode(name);
    const body = stored ? data : new Uint8Array(deflateRawSync(data));
    const crc = crc32(data);
    const head = [...u16(20), ...u16(0), ...u16(stored ? 0 : 8),
      ...u16(0), ...u16(0), ...u32(crc), ...u32(body.length),
      ...u32(data.length), ...u16(n.length), ...u16(0)];
    const offset = chunks.length;
    chunks.push(...u32(0x04034b50), ...head, ...n, ...body);
    central.push(...u32(0x02014b50), ...u16(20), ...head, ...u16(0),
      ...u16(0), ...u16(0), ...u32(0), ...u32(offset), ...n);
  }
  const cdOffset = chunks.length;
  const count = Object.keys(parts).length;
  return new Uint8Array([...chunks, ...central, ...u32(0x06054b50),
    ...u16(0), ...u16(0), ...u16(count), ...u16(count),
    ...u32(central.length), ...u32(cdOffset), ...u16(0)]);
}

const colName = (i: number) => String.fromCharCode(65 + i);

function cellXml(ref: string, c: XCell, strings: string[] | null): string {
  if (typeof c === "number") return `<c r="${ref}"><v>${c}</v></c>`;
  if (typeof c === "string") {
    if (strings === null) {
      return `<c r="${ref}" t="inlineStr"><is><t>${esc(c)}</t></is></c>`;
    }
    strings.push(c);
    return `<c r="${ref}" t="s"><v>${strings.length - 1}</v></c>`;
  }
  if ("f" in c) return `<c r="${ref}"><f>${esc(c.f)}</f><v>${c.v}</v></c>`;
  return `<c r="${ref}" s="${c.fmt}"><v>${c.v}</v></c>`;
}

function sheetXml(rows: XCell[][], strings: string[] | null): string {
  const body = rows.map((r, i) => `<row r="${i + 1}">` + r.map((c, j) =>
    c === "" ? "" : cellXml(`${colName(j)}${i + 1}`, c, strings)).join("") +
    "</row>").join("");
  return `<?xml version="1.0"?><worksheet xmlns="x"><sheetData>${body}` +
    "</sheetData></worksheet>";
}

/** `cellXfs` index i uses number format id i (0 to 47). */
function stylesXml(): string {
  const xfs = Array.from({ length: 48 }, (_, i) =>
    `<xf numFmtId="${i}"/>`).join("");
  return `<styleSheet><cellXfs count="48">${xfs}</cellXfs></styleSheet>`;
}

/** A minimal one-sheet workbook. `{ v, fmt }` cells use format `fmt`. */
export function buildXlsx(o: XlsxOpts): Uint8Array {
  const strings = o.sharedStrings === false ? null : [] as string[];
  const sheet = sheetXml(o.rows, strings);
  const pr = o.date1904 ? "<workbookPr date1904=\"1\"/>" : "";
  const parts: Record<string, string> = {
    "[Content_Types].xml": "<Types/>",
    "xl/workbook.xml": `<workbook xmlns:r="r">${pr}<sheets>` +
      "<sheet name=\"Staff\" sheetId=\"1\" r:id=\"rId1\"/></sheets>" +
      "</workbook>",
    "xl/_rels/workbook.xml.rels": "<Relationships><Relationship " +
      "Id=\"rId1\" Target=\"worksheets/sheet1.xml\"/></Relationships>",
    "xl/worksheets/sheet1.xml": sheet,
    "xl/styles.xml": stylesXml(),
  };
  if (strings !== null) {
    parts["xl/sharedStrings.xml"] = "<sst>" + strings.map((s) =>
      `<si><t>${esc(s)}</t></si>`).join("") + "</sst>";
  }
  Object.assign(parts, o.extra ?? {});
  return buildZip(Object.fromEntries(Object.entries(parts)
    .map(([k, v]) => [k, enc.encode(v)])), o.stored);
}
