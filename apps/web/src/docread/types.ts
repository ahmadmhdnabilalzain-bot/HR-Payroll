/**
 * Document intelligence: the vocabulary (docs/specs/2026-11-29-document-
 * intelligence.md). One port reads a file into typed fields with a mark
 * and a region each; people check and correct; a draft lands in the
 * target's own flow and a named person signs it off. Plain data so the
 * rules can be tested without a screen.
 */
export type DocClass = "invoice" | "quotation" | "receipt" | "fine-notice" |
  "identity-document" | "unknown";

/** Where a draft lands. One reading has one target. */
export type Target = "expense" | "payable" | "pro-quote" | "fine" |
  "it-cost" | "employee-doc";

export const TARGETS: readonly Target[] = ["expense", "payable", "pro-quote",
  "fine", "it-cost", "employee-doc"];

export type FieldKey =
  | "supplier" | "trn" | "address" | "number" | "issueDate" | "dueDate"
  | "currency" | "subtotal" | "vat" | "total" | "iban" | "po"
  | "noticeNumber" | "plate" | "place" | "offenceDate" | "amount"
  | "holder" | "docType" | "idNumber" | "idIssued" | "idExpires";

/** Marks, not percentages, until accuracy is measured on a sample. */
export type Mark = "sure" | "check" | "unsure";

export type FieldSource = "xml" | "text-layer" | "ocr" | "manual";

/** A box on a page in PDF points, origin at the top of the page. */
export interface Region { page: number; x: number; y: number; w: number;
  h: number }

export interface ReadField {
  key: FieldKey;
  value: string;
  confidence: Mark;
  /** How it was found, in words (24b rule 7: say what was inferred). */
  basis: string;
  source: FieldSource;
  region: Region | null;
}

export interface ReadLine {
  description: string;
  qty: string;
  unit: string;
  amount: string;
  region: Region | null;
}

/** One run of text as the file draws it (the left pane draws these). */
export interface PageRun { x: number; y: number; w: number; size: number;
  text: string; money: boolean }

export interface PageText { width: number; height: number;
  runs: PageRun[] }

export type RefusalReason = "image" | "encrypted" | "no-text" | "empty" |
  "too-big" | "not-a-pdf" | "unsupported";

export type ReadResult =
  | { ok: true; docClass: DocClass; classBasis: string;
    language: "en" | "ar" | "other"; pages: PageText[];
    fields: ReadField[]; lines: ReadLine[]; notes: string[] }
  | { ok: false; reason: RefusalReason; message: string };

export interface ReadRequest { bytes: Uint8Array; mime: string;
  name: string }

/** THE PORT. The browser build has the demo reader only. */
export interface DocumentReader {
  readonly id: string;
  readonly kind: "demo" | "service";
  /** Shown on screen next to every reading. */
  readonly statement: string;
  read(req: ReadRequest): Promise<ReadResult>;
}

export const DEMO_STATEMENT = "Demo reader: reads the sample documents " +
  "and text PDFs; the live product uses a document-AI service.";

export const CANNOT_READ = "I could not read this file: enter the details.";
