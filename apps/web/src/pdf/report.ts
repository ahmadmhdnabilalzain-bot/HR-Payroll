import type { Cell } from "../lib/csv";
import type { PdfAlign, PdfDoc, PdfSection } from "./types";

/** "payroll-summary-rpt-2026-1027-417.pdf": the title, then the ref. */
export function pdfName(doc: PdfDoc): string {
  const slug = (t: string): string => t.toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
  const ref = doc.reference === undefined ? "" : `-${slug(doc.reference)}`;
  return `${slug(doc.title) || "document"}${ref}.pdf`;
}

/**
 * A report page as a PDF: its figure, its table (the rows the page
 * draws, the total in bold), its note and its foot. The screen and
 * the file are built from the same rows.
 */
export function reportPdf(p: {
  title: string;
  period?: string | undefined;
  figure?: { label: string; value: Cell } | undefined;
  columns: { label: string; end?: boolean | undefined;
    money?: boolean | undefined }[];
  rows: Cell[][];
  total?: Cell[] | undefined;
  note?: string | undefined;
  foot?: string | undefined;
  extra?: Partial<PdfDoc> | undefined;
}): PdfDoc {
  const align: PdfAlign[] = p.columns.map((c) =>
    c.end === true ? "end" : "start");
  const money = p.columns.flatMap((c, j) => c.money === true ? [j] : []);
  const main: PdfSection = {
    ...(p.figure === undefined ? {}
      : { kvs: [[p.figure.label, p.figure.value]] }),
    table: { columns: p.columns.map((c) => c.label), rows: p.rows, align,
      ...(p.total === undefined ? {} : { total: p.total }),
      ...(money.length === 0 ? {} : { money }) },
  };
  const tail = [p.note, p.foot].filter((x): x is string =>
    x !== undefined && x !== "");
  const wide = p.columns.length > 6;
  return {
    kind: "report",
    title: p.title,
    ...(p.period === undefined ? {} : { subtitle: p.period }),
    landscape: wide,
    ...p.extra,
    sections: [main, ...(tail.length === 0 ? [] : [{ paragraphs: tail }]),
      ...(p.extra?.sections ?? [])],
  };
}
