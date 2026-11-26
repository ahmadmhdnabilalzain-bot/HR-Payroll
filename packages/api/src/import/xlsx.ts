import { IMPORT_LIMITS } from "@payroll/contract";
import { ApiError } from "../http/errors";
import { kids, localName, parseXml, textOf, type XmlNode } from "./xml";
import { cellRef, formatKind, serialToText, type NumFmt } from
  "./xlsx-cells";
import { readZip } from "./zip";

const decoder = new TextDecoder("utf-8", { fatal: false });
/** Product default: a sheet row number above this is refused. */
const MAX_ROW_NUMBER = 200000;

const broken = (why: string) => new ApiError("IMPORT_PARSE_FAILED",
  `The workbook could not be read (${why}).`, { line: "0" });

function part(files: Map<string, Uint8Array>, name: string)
  : XmlNode | null {
  const b = files.get(name);
  return b === undefined ? null : parseXml(decoder.decode(b));
}

function must(files: Map<string, Uint8Array>, name: string): XmlNode {
  const n = part(files, name);
  if (n === null) throw broken(`missing ${name}`);
  return n;
}

/** First sheet: its name and its part path inside the zip. */
function firstSheet(files: Map<string, Uint8Array>) {
  const wb = must(files, "xl/workbook.xml");
  const sheet = kids(kids(wb, "sheets")[0] ?? wb, "sheet")[0];
  if (sheet === undefined) throw broken("no sheet");
  const rid = Object.entries(sheet.attrs)
    .find(([k]) => k.endsWith(":id"))?.[1];
  const rels = must(files, "xl/_rels/workbook.xml.rels");
  const rel = kids(rels, "Relationship").find((r) => r.attrs.Id === rid);
  if (rel === undefined) throw broken("no sheet relationship");
  const target = rel.attrs.Target ?? "";
  const path = target.startsWith("/") ? target.slice(1) : `xl/${target}`;
  const pr = kids(wb, "workbookPr")[0];
  const date1904 = pr?.attrs.date1904 === "1" ||
    pr?.attrs.date1904 === "true";
  return { name: sheet.attrs.name ?? "", path, date1904 };
}

/** Shared strings: each `si` as the text of its runs (no phonetics). */
function sharedStrings(files: Map<string, Uint8Array>): string[] {
  const sst = part(files, "xl/sharedStrings.xml");
  if (sst === null) return [];
  return kids(sst, "si").map(stringItem);
}

function stringItem(si: XmlNode): string {
  return si.children.filter((x): x is XmlNode => typeof x !== "string" &&
    localName(x) !== "rPh" && localName(x) !== "phoneticPr")
    .map(textOf).join("");
}

/** Style index to number format kind (cellXfs order). */
function styles(files: Map<string, Uint8Array>): NumFmt[] {
  const st = part(files, "xl/styles.xml");
  if (st === null) return [];
  const codes = new Map<number, string>();
  for (const n of kids(kids(st, "numFmts")[0] ?? st, "numFmt")) {
    codes.set(Number(n.attrs.numFmtId), n.attrs.formatCode ?? "");
  }
  const xfs = kids(kids(st, "cellXfs")[0] ?? st, "xf");
  return xfs.map((x) => {
    const id = Number(x.attrs.numFmtId ?? 0);
    return formatKind(id, codes.get(id));
  });
}

interface Ctx {
  strings: string[];
  fmts: NumFmt[];
  date1904: boolean;
}

function cellValue(c: XmlNode, ctx: Ctx): string {
  const t = c.attrs.t ?? "n";
  const v = kids(c, "v")[0];
  const raw = v === undefined ? "" : textOf(v);
  if (t === "inlineStr") return kids(c, "is").map(stringItem).join("");
  if (t === "s") return ctx.strings[Number(raw)] ?? "";
  if (t === "b") return raw === "1" ? "TRUE" : raw === "" ? "" : "FALSE";
  if (t === "str" || t === "e" || raw === "") return raw;
  const f = ctx.fmts[Number(c.attrs.s ?? 0)];
  const n = Number(raw);
  if (f !== undefined && (f.date || f.time) && Number.isFinite(n)) {
    return serialToText(n, f, ctx.date1904);
  }
  return raw;
}

function placeCells(row: XmlNode, ctx: Ctx, out: string[][],
  fallbackRow: number): number {
  const rowNo = Number(row.attrs.r ?? fallbackRow);
  if (!Number.isSafeInteger(rowNo) || rowNo < 1 ||
    rowNo > MAX_ROW_NUMBER) throw new ApiError("IMPORT_FILE_TOO_COMPLEX");
  const cells: string[] = [];
  let next = 0;
  for (const c of kids(row, "c")) {
    const ref = c.attrs.r === undefined ? null : cellRef(c.attrs.r);
    const col = ref?.col ?? next;
    next = col + 1;
    const value = cellValue(c, ctx);
    if (value === "") continue;
    if (col >= IMPORT_LIMITS.maxColumns) {
      throw new ApiError("IMPORT_TOO_MANY_COLUMNS");
    }
    while (cells.length < col) cells.push("");
    cells[col] = value;
  }
  while (out.length < rowNo - 1) out.push([]);
  out[rowNo - 1] = cells;
  return rowNo;
}

/**
 * The first sheet of an XLSX workbook as rows of cell text (Ruling 4):
 * shared and inline strings, numbers as stored, booleans, dates and
 * times by number format, cached formula values; references place
 * cells, so gaps stay empty.
 */
export function readXlsx(bytes: Uint8Array)
  : { sheetName: string; rows: string[][] } {
  const files = readZip(bytes);
  const sheet = firstSheet(files);
  const ctx: Ctx = { strings: sharedStrings(files), fmts: styles(files),
    date1904: sheet.date1904 };
  const ws = must(files, sheet.path);
  const data = kids(ws, "sheetData")[0];
  const rows: string[][] = [];
  let last = 0;
  for (const r of data === undefined ? [] : kids(data, "row")) {
    last = placeCells(r, ctx, rows, last + 1);
  }
  return { sheetName: sheet.name, rows };
}
