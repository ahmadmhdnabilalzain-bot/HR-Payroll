import type { z } from "zod";
import {
  READING_FIELD_KEYS,
  BillFromReading as BillFromReadingSchema,
  type ReadingFieldKey,
} from "./ledger-payables";
import { SAFE_TEXT } from "./primitives";

type BillFromReading = z.infer<typeof BillFromReadingSchema>;

/**
 * The document reader's result as a draft bill's request body.
 *
 * Pure and structural: the input types below describe the shape the
 * web document reader (`apps/web/src/docread`) produces, without
 * importing it, so the browser and the server can both use this file.
 * The result is only a request body. It creates a DRAFT bill when
 * sent; nothing is submitted, signed off or booked by it, and a person
 * signs off on the approval spine afterwards.
 *
 * Rules, each pinned by a test:
 *  - a mark is not a percentage: it is carried as `mark` and also as an
 *    ordinal rank in `confidence` (see MARK_RANK); 1 stays reserved for
 *    a transcription from an electronic invoice;
 *  - an amount is only cleaned of grouping commas, spaces and "AED";
 *    it is never rounded, completed or converted, and one that is not a
 *    plain amount is passed on as written so the server lists it as
 *    unread for the person to fix;
 *  - VAT is never worked out from a rate: a line's VAT is the line's
 *    own printed VAT, and the reader has none, so it is null;
 *  - a field with no place on a supplier bill is dropped and reported;
 *    a value the server would refuse (control or bidi characters, too
 *    long) is dropped and reported, never edited;
 *  - a note names a code and a key, never a value from the document.
 */
export type ReadMark = "sure" | "check" | "unsure";

/** An ordinal rank, not a measured probability (spec 24b, 3.15). */
export const MARK_RANK: Readonly<Record<ReadMark, number>> = {
  unsure: 0.25, check: 0.5, sure: 0.75 };

export interface ReaderField {
  key: string;
  value: string;
  confidence: ReadMark;
  source: "xml" | "text-layer" | "ocr" | "manual";
  region: { page: number } | null;
}

export interface ReaderLine {
  description: string;
  qty: string;
  /** The unit price as printed. */
  unit: string;
  /** The line's net amount as printed. */
  amount: string;
}

export type ReaderResult =
  | { ok: true; docClass: string; fields: readonly ReaderField[];
    lines: readonly ReaderLine[] }
  | { ok: false; reason: string; message: string };

export interface MapperNote {
  code: "KEY_NOT_ON_A_BILL" | "VALUE_REFUSED" | "AMOUNT_NOT_PLAIN"
    | "NOT_AN_INVOICE" | "DUPLICATE_KEY" | "LINE_VALUE_REFUSED";
  key: string;
}

export type MapResult =
  | { ok: true; body: BillFromReading; notes: MapperNote[] }
  | { ok: false; code: "READER_REFUSED" | "TOO_MANY_LINES" | "BAD_FILE_HASH"
    | "BAD_ENTITY"; reason: string };

export interface MapContext {
  entityId: string;
  supplierId?: string | null;
  readerId: string;
  readerKind: "demo" | "service";
  fileId: string | null;
  /** The SHA-256 of the file's bytes, 64 lowercase hex characters. */
  sha256: string;
}

const MAX_LINES = 200;
const AMOUNT_KEYS: readonly ReadingFieldKey[] = ["subtotal", "vat",
  "total"];
const PLAIN = /^\d{1,16}(?:\.\d{1,2})?$/;

/** Grouping commas, spaces and the currency word out; nothing else. */
export function cleanAmount(raw: string): string {
  return raw.replace(/AED/gi, "").replace(/[\s,]/g, "");
}

const isKey = (k: string): k is ReadingFieldKey =>
  (READING_FIELD_KEYS as readonly string[]).includes(k);

const ok = (v: string, max: number): boolean =>
  v.length <= max && SAFE_TEXT.test(v);

export function billReadingFrom(r: ReaderResult, c: MapContext): MapResult {
  if (!r.ok) return { ok: false, code: "READER_REFUSED", reason: r.reason };
  if (!/^[0-9a-f]{64}$/.test(c.sha256)) {
    return { ok: false, code: "BAD_FILE_HASH", reason: "sha256" };
  }
  if (r.lines.length > MAX_LINES) {
    return { ok: false, code: "TOO_MANY_LINES", reason: "lines" };
  }
  const notes: MapperNote[] = [];
  if (r.docClass !== "invoice") {
    notes.push({ code: "NOT_AN_INVOICE", key: "docClass" });
  }
  const fields: Partial<Record<ReadingFieldKey, {
    value: string; confidence: number; mark: ReadMark;
    source: ReaderField["source"]; page?: number }>> = {};
  for (const f of r.fields) {
    if (!isKey(f.key)) {
      notes.push({ code: "KEY_NOT_ON_A_BILL", key: f.key });
      continue;
    }
    if (fields[f.key] !== undefined) {
      notes.push({ code: "DUPLICATE_KEY", key: f.key });
      continue;
    }
    const isAmount = AMOUNT_KEYS.includes(f.key);
    const value = isAmount ? cleanAmount(f.value) : f.value;
    if (!ok(value, 500)) {
      notes.push({ code: "VALUE_REFUSED", key: f.key });
      continue;
    }
    if (isAmount && !PLAIN.test(value)) {
      notes.push({ code: "AMOUNT_NOT_PLAIN", key: f.key });
    }
    const page = f.region?.page;
    fields[f.key] = { value, confidence: MARK_RANK[f.confidence],
      mark: f.confidence, source: f.source,
      ...(page !== undefined && page >= 1 && page <= 500 ? { page } : {}) };
  }
  const lines: BillFromReading["reading"]["lines"] = [];
  r.lines.forEach((l, i) => {
    const net = cleanAmount(l.amount);
    const unit = cleanAmount(l.unit);
    const qty = l.qty.replace(/[\s,]/g, "");
    if (!ok(l.description, 300) || !ok(net, 20) || !ok(unit, 20) ||
      !ok(qty, 20)) {
      notes.push({ code: "LINE_VALUE_REFUSED", key: `lines[${i}]` });
      return;
    }
    if (!PLAIN.test(net)) {
      notes.push({ code: "AMOUNT_NOT_PLAIN", key: `lines[${i}].net` });
    }
    lines.push({ description: l.description.trim(),
      quantity: qty === "" ? null : qty,
      unitPrice: unit === "" ? null : unit, net, vat: null });
  });
  return { ok: true, notes, body: { entityId: c.entityId,
    ...(c.supplierId === undefined ? {} : { supplierId: c.supplierId }),
    reading: { readerId: c.readerId, readerKind: c.readerKind,
      fileId: c.fileId, sha256: c.sha256, fields, lines } } };
}
