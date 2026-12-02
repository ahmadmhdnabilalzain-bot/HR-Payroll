import type { PdfCell, PdfDoc, PdfTable } from "./types";

/**
 * Whether a document states an amount: an amount in fils, a figure in a
 * pay column, or running text with its currency written beside it
 * ("AED 43,600.00"). A figure with no currency and no pay column (an
 * employee number, a count) is not an amount here. Pure, so the download
 * and print guard can use it without a screen.
 */

/** The currency words the writers print (AED, and د.إ / درهم in Arabic). */
const CURRENCY = /AED|د\.إ|درهم/u;

const isBlank = (c: PdfCell): boolean => c === "" || c === "-";

function textHasAmount(t: string): boolean {
  return CURRENCY.test(t);
}

function cellHasAmount(c: PdfCell, pay: boolean): boolean {
  if (typeof c === "object") return true;
  if (typeof c === "string") return textHasAmount(c) || (pay && !isBlank(c));
  return pay;
}

function tableHasAmount(t: PdfTable): boolean {
  const pay = new Set(t.money ?? []);
  const rows = t.total === undefined ? t.rows : [...t.rows, t.total];
  return t.columns.some(textHasAmount) || rows.some((r) =>
    r.some((c, j) => cellHasAmount(c, pay.has(j))));
}

export function carriesAmount(doc: PdfDoc): boolean {
  const field = ([k, v]: [string, PdfCell]): boolean =>
    textHasAmount(k) || cellHasAmount(v, false);
  return textHasAmount(doc.title) ||
    (doc.subtitle !== undefined && textHasAmount(doc.subtitle)) ||
    (doc.meta ?? []).some(field) ||
    doc.sections.some((x) => (x.heading !== undefined &&
      textHasAmount(x.heading)) || (x.paragraphs ?? []).some(textHasAmount) ||
      (x.kvs ?? []).some(field) ||
      (x.table !== undefined && tableHasAmount(x.table)));
}
