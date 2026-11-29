import type { PdfDoc } from "../pdf/types";
import { MONEY_MASK, amountsHidden, maskMoney } from "../ui/mask";
import { toCsv, type Cell } from "./csv";
import type { Sheet } from "./xlsx";

/**
 * What "Download CSV" and "Download Excel" write, for one document:
 * plain sheets (a header and rows of cells). Built from the rows a
 * screen draws, or from the same `PdfDoc` its PDF is made from, so the
 * three files agree. The viewer's rule is applied here, once: while
 * amounts are hidden, or for the IT role, every amount is the mask.
 */

export type ExportSource = PdfDoc | readonly Sheet[];

export interface Viewer {
  hideAmounts: boolean;
  role: string;
}

/** One report table as a sheet. */
export function reportSheet(p: { title: string; period?: string | undefined;
  columns: readonly string[]; rows: readonly (readonly Cell[])[];
  total?: readonly Cell[] | undefined }): Sheet {
  return { name: p.title, title: p.title,
    ...(p.period === undefined ? {} : { subtitle: p.period }),
    header: p.columns, rows: p.rows,
    ...(p.total === undefined ? {} : { total: p.total }) };
}

/**
 * A PDF document as sheets: one per table, then one "Details" sheet of
 * its fields (reference, meta, key-value lines, addressee, signers).
 * A letter's own paragraphs are not exported: only its fields.
 */
export function sheetsOfPdf(doc: PdfDoc): Sheet[] {
  const sheets: Sheet[] = [];
  const sub = doc.subtitle;
  for (const s of doc.sections) {
    if (s.table === undefined) continue;
    sheets.push({ name: s.heading ?? doc.title,
      title: s.heading === undefined ? doc.title
        : `${doc.title}: ${s.heading}`,
      ...(sub === undefined ? {} : { subtitle: sub }),
      header: s.table.columns, rows: s.table.rows,
      ...(s.table.total === undefined ? {} : { total: s.table.total }) });
  }
  const fields: Cell[][] = [];
  if (doc.reference !== undefined) fields.push(["Reference", doc.reference]);
  for (const [k, v] of doc.meta ?? []) fields.push([k, v]);
  for (const s of doc.sections) {
    for (const [k, v] of s.kvs ?? []) {
      fields.push([s.heading === undefined ? k : `${s.heading}: ${k}`, v]);
    }
  }
  if (doc.to !== undefined && doc.to.length > 0) {
    fields.push(["To", doc.to.join(", ")]);
  }
  for (const g of doc.signers ?? []) {
    fields.push([`Signer: ${g.role}`, `${g.name}, ${g.signedOn}`]);
  }
  if (fields.length > 0 || sheets.length === 0) {
    sheets.push({ name: sheets.length === 0 ? doc.title : "Details",
      title: doc.title, ...(sub === undefined ? {} : { subtitle: sub }),
      header: ["Field", "Value"], rows: fields });
  }
  return sheets;
}

function maskCell(c: Cell): Cell {
  if (typeof c === "string") return maskMoney(c);
  if (typeof c === "number") return c;
  return MONEY_MASK;
}

/** Every amount in the sheets (cells, titles, tab names) as the mask. */
export function maskSheets(sheets: readonly Sheet[]): Sheet[] {
  return sheets.map((s) => ({ ...s,
    name: maskMoney(s.name),
    ...(s.title === undefined ? {} : { title: maskMoney(s.title) }),
    ...(s.subtitle === undefined ? {} : { subtitle: maskMoney(s.subtitle) }),
    header: s.header.map(maskMoney),
    rows: s.rows.map((r) => r.map(maskCell)),
    ...(s.total === undefined ? {} : { total: s.total.map(maskCell) }) }));
}

/** The sheets this viewer may take away. */
export function sheetsFor(src: ExportSource, viewer: Viewer | undefined)
  : Sheet[] {
  const isDoc = !Array.isArray(src);
  const sheets = isDoc ? sheetsOfPdf(src as PdfDoc)
    : [...(src as readonly Sheet[])];
  const hide = (isDoc && (src as PdfDoc).hideAmounts === true) ||
    (viewer !== undefined && amountsHidden(viewer));
  return hide ? maskSheets(sheets) : sheets;
}

/**
 * The CSV: one sheet is its header and rows (as a report always
 * wrote it); several are stacked, each under its title line, with a
 * blank line between.
 */
export function csvOfSheets(sheets: readonly Sheet[]): string {
  const rowsOf = (s: Sheet): Cell[][] => [[...s.header], ...s.rows
    .map((r) => [...r]), ...(s.total === undefined ? [] : [[...s.total]])];
  if (sheets.length === 1) return toCsv(rowsOf(sheets[0]!));
  const rows: Cell[][] = [];
  sheets.forEach((s, i) => {
    if (i > 0) rows.push([]);
    rows.push([s.title ?? s.name], ...rowsOf(s));
  });
  return toCsv(rows);
}

/** "payroll-2026-10" from "payroll-2026-10.csv" or ".pdf" or none. */
export function baseName(name: string): string {
  return name.replace(/\.(csv|pdf|xlsx)$/i, "");
}

/** RFC 4180 text back to rows (quotes, CRLF, a leading BOM). */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const src = text.replace(/^﻿/, "");
  for (let i = 0; i < src.length; i++) {
    const c = src[i]!;
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(cell);
      cell = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += c;
  }
  if (cell !== "" || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

/** A CSV file's text as one sheet (the first line is the header). */
export function sheetOfCsv(name: string, text: string): Sheet {
  const [header = [], ...rows] = parseCsv(text);
  return { name, header, rows };
}
