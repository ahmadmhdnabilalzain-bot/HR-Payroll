import type { PdfCell, PdfSection } from "../pdf/types";

/**
 * The DEWS statement as PDF sections, built from the same rows the
 * screen and the CSV draw, so the file and the screen show one set of
 * figures. Pure: the report screen passes its table in and hands the
 * sections to the PDF generator. Pattern: the GCC section in
 * reports/pension/tables.ts (gccPdfSections).
 */

export interface DewsStatementTable {
  /** Column labels, in order. */
  columns: readonly string[];
  rows: readonly (readonly PdfCell[])[];
  total: readonly PdfCell[];
  /** The note under the table, already in words ("as we read it"). */
  note: string;
  /** Column indexes that hold pay figures (masked while hidden). */
  money: readonly number[];
  /** Column indexes that are end-aligned (amounts, dates). */
  end: readonly number[];
}

/** One heading, the statement table and its note as a paragraph. */
export function dewsStatementSections(heading: string,
  t: DewsStatementTable): PdfSection[] {
  const align = t.columns.map((_, i) => (t.end.includes(i) ? "end" as const
    : "start" as const));
  return [{ heading, table: { columns: [...t.columns],
    rows: t.rows.map((r) => [...r]), align, total: [...t.total],
    money: [...t.money] } },
  { paragraphs: [t.note] }];
}
