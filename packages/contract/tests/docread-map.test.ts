import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  BillFromReading,
  billReadingFrom,
  cleanAmount,
  MARK_RANK,
  type MapContext,
  type ReaderField,
  type ReaderLine,
  type ReaderResult,
} from "../src";

const CTX: MapContext = { entityId: "7b1e0f84-0000-4000-8000-000000000a01",
  readerId: "demo", readerKind: "demo", fileId: null,
  sha256: "c".repeat(64) };

const field = (key: string, value: string, o: Partial<ReaderField> = {})
  : ReaderField => ({ key, value, confidence: "sure", source: "text-layer",
  region: { page: 1 }, ...o });
const line = (o: Partial<ReaderLine> = {}): ReaderLine => ({
  description: "Hosting", qty: "2", unit: "1,000.00", amount: "2,000.00",
  ...o });
const read = (fields: ReaderField[], lines: ReaderLine[] = [line()],
  docClass = "invoice"): ReaderResult => ({ ok: true, docClass, fields,
  lines });

/** Fils as the reader shows them: "1,234.50". */
const shown = (f: bigint): string => {
  const whole = (f / 100n).toString().replace(/\B(?=(\d{3})+$)/g, ",");
  return `${whole}.${(f % 100n).toString().padStart(2, "0")}`;
};

describe("reader result to a draft bill request", () => {
  it("a good reading becomes a body the server's schema accepts", () => {
    const r = billReadingFrom(read([
      field("supplier", "Acme Software LLC"), field("trn", "100123456700003"),
      field("number", "INV-7"), field("issueDate", "2026-11-02"),
      field("currency", "AED"), field("subtotal", "2,000.00"),
      field("vat", "100.00"), field("total", "AED 2,100.00",
        { confidence: "check" })]), { ...CTX, supplierId: null });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.notes).toEqual([]);
    expect(BillFromReading.safeParse(r.body).success).toBe(true);
    const f = r.body.reading.fields;
    expect(f.total).toMatchObject({ value: "2100.00", mark: "check",
      confidence: MARK_RANK.check, source: "text-layer", page: 1 });
    expect(f.subtotal?.value).toBe("2000.00");
    expect(r.body.reading.lines).toEqual([{ description: "Hosting",
      quantity: "2", unitPrice: "1000.00", net: "2000.00", vat: null }]);
  });

  it("a mark is an ordinal rank and never reaches 1", () => {
    expect(MARK_RANK.unsure).toBeLessThan(MARK_RANK.check);
    expect(MARK_RANK.check).toBeLessThan(MARK_RANK.sure);
    expect(MARK_RANK.sure).toBeLessThan(1);
  });

  it("a refused read is passed on, with no body", () => {
    const r = billReadingFrom({ ok: false, reason: "image",
      message: "I could not read this file" }, CTX);
    expect(r).toEqual({ ok: false, code: "READER_REFUSED",
      reason: "image" });
  });

  it("fields that are not on a bill are dropped and named, not valued",
    () => {
      const r = billReadingFrom(read([field("supplier", "Acme"),
        field("plate", "A 12345"), field("idNumber", "784-1999-1234567-1"),
        field("supplier", "Second Acme")]), CTX);
      if (!r.ok) throw new Error("refused");
      expect(r.notes).toEqual([
        { code: "KEY_NOT_ON_A_BILL", key: "plate" },
        { code: "KEY_NOT_ON_A_BILL", key: "idNumber" },
        { code: "DUPLICATE_KEY", key: "supplier" }]);
      expect(JSON.stringify(r.notes)).not.toContain("784");
      expect(r.body.reading.fields.supplier?.value).toBe("Acme");
      expect(Object.keys(r.body.reading.fields)).toEqual(["supplier"]);
    });

  it("a value the server would refuse is dropped and reported, never " +
    "edited", () => {
    const r = billReadingFrom(read([
      field("supplier", "Acme‮LLC"), field("number", "x".repeat(501)),
      field("po", "PO-1")], [line({ description: "Bad\u0007row" }),
      line({ description: "Fine" })]), CTX);
    if (!r.ok) throw new Error("refused");
    expect(r.notes).toEqual([
      { code: "VALUE_REFUSED", key: "supplier" },
      { code: "VALUE_REFUSED", key: "number" },
      { code: "LINE_VALUE_REFUSED", key: "lines[0]" }]);
    expect(Object.keys(r.body.reading.fields)).toEqual(["po"]);
    expect(r.body.reading.lines.map((l) => l.description))
      .toEqual(["Fine"]);
    expect(BillFromReading.safeParse(r.body).success).toBe(true);
  });

  it("an amount is cleaned, never rounded or completed", () => {
    const table: [string, string, boolean][] = [
      ["1,234.50", "1234.50", true], ["AED 1,000.00", "1000.00", true],
      ["aed1 000.5", "1000.5", true], ["100", "100", true],
      ["12.345", "12.345", false], ["1.2.3", "1.2.3", false],
      ["-5.00", "-5.00", false], ["", "", false], ["1e3", "1e3", false],
      ["١٢٣٫٠٠", "١٢٣٫٠٠", false],
    ];
    for (const [raw, want, plain] of table) {
      expect(cleanAmount(raw), raw).toBe(want);
      const r = billReadingFrom(read([field("total", raw)], []), CTX);
      if (!r.ok) throw new Error("refused");
      expect(r.notes.some((n) => n.code === "AMOUNT_NOT_PLAIN"), raw)
        .toBe(!plain);
    }
  });

  it("any amount the reader shows comes out with the same fils",
    () => {
      fc.assert(fc.property(fc.bigInt({ min: 0n, max: 10n ** 15n }),
        (f) => {
          const out = cleanAmount(`AED ${shown(f)}`);
          expect(out).toBe(`${f / 100n}.${(f % 100n).toString()
            .padStart(2, "0")}`);
        }), { numRuns: 300 });
    });

  it("VAT on a line stays empty: no rate is applied", () => {
    const r = billReadingFrom(read([field("subtotal", "100.00"),
      field("vat", "5.00")], [line({ amount: "100.00" })]), CTX);
    if (!r.ok) throw new Error("refused");
    expect(r.body.reading.lines.every((l) => l.vat === null)).toBe(true);
  });

  it("a document that is not an invoice is flagged, not switched", () => {
    const r = billReadingFrom(read([field("supplier", "Acme")], [],
      "quotation"), CTX);
    if (!r.ok) throw new Error("refused");
    expect(r.notes).toEqual([{ code: "NOT_AN_INVOICE", key: "docClass" }]);
  });

  it("refuses a bad file hash and too many lines", () => {
    expect(billReadingFrom(read([]), { ...CTX, sha256: "xyz" }))
      .toMatchObject({ ok: false, code: "BAD_FILE_HASH" });
    const many = Array.from({ length: 201 }, () => line());
    expect(billReadingFrom(read([], many), CTX))
      .toMatchObject({ ok: false, code: "TOO_MANY_LINES" });
  });
});
