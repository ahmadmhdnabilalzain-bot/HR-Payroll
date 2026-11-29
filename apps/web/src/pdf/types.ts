import type { Lang } from "../i18n/types";
import type { Cell } from "../lib/csv";

/**
 * A document the PDF generator lays out (DEMO.md, "PDF documents").
 * Plain data only: the screens hand over the rows they draw, so the
 * file and the screen show the same figures.
 */

/** Text, a whole number, or an amount in fils (as a report cell). */
export type PdfCell = Cell;

export type PdfKind = "report" | "letter" | "payslip" | "statement" |
  "list";

export type PdfAlign = "start" | "end";

export interface PdfTable {
  columns: string[];
  rows: PdfCell[][];
  /** Per column; numbers and amounts default to "end". */
  align?: PdfAlign[];
  /** Bold under a rule (a report's total row). */
  total?: PdfCell[];
  /**
   * Columns (by index) that hold pay figures. While amounts are
   * hidden every cell of such a column is masked by its place, whatever
   * it holds: text, a bare number or an amount in fils.
   */
  money?: number[];
}

export interface PdfSection {
  heading?: string;
  paragraphs?: string[];
  table?: PdfTable;
  kvs?: [string, PdfCell][];
}

export interface PdfSigner {
  name: string;
  role: string;
  /** ISO date ("2026-10-27") or display text. */
  signedOn: string;
  /** Draw the company stamp beside the signature. */
  stamp?: boolean;
}

export interface PdfDoc {
  kind: PdfKind;
  title: string;
  subtitle?: string;
  /** "RPT-2026-1027-001"; worked out from kind and title if left out. */
  reference?: string;
  meta?: [string, PdfCell][];
  sections: PdfSection[];
  signers?: PdfSigner[];
  /** A4 landscape for wide tables (default portrait). */
  landscape?: boolean;
  /** Masks every amount inside the file as "AED ••••••". */
  hideAmounts?: boolean;
  /** The letter's own code (letterCodeOf(letterId, employeeId)). */
  verification?: string;
  /** Or the letter it is, so the file works the code out itself. */
  verifyOf?: { letterId: string; employeeId: string };
  /** Letters: the addressee block under the letterhead. */
  to?: string[];
  /** ISO; default the demo clock (2026-10-27). */
  generatedOn?: string;
  /**
   * "ar": the file is Arabic, the page mirrored and text read right to
   * left (the document's own strings must already be Arabic). Left out
   * or "en": the English writer, unless a string holds an Arabic
   * letter, which is then drawn left to right and never as "?".
   */
  lang?: Lang;
  /**
   * Digits of an Arabic file. Left out: the client's setting
   * (LETTERHEAD.arabicIndicDigits). Western digits otherwise.
   */
  digits?: "western" | "arabic-indic";
}
