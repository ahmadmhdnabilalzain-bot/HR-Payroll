import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  adjustDocument,
  computeDocumentVat,
  ledgerNeg,
  ledgerSum,
  type LedgerFils,
  type VatLineInput,
} from "../src/index";
import { F, linesArb, permille, RATES } from "./vat-helpers";

const std = (id: string, net: number): VatLineInput =>
  ({ id, net: F(net), treatment: "standard" });

describe("credit notes and corrections (DL 62-63, ER 60)", () => {
  const invoice = computeDocumentVat([std("a", 10000), std("b", 5000)],
    RATES);

  it("golden DL 62(2): over-charge is a credit note on the difference",
    () => {
      const n = adjustDocument(invoice, { a: F(6000) }, RATES);
      expect(n.kind).toBe("credit-note");
      expect(n.valueOnInvoice).toBe(15000n);
      expect(n.correctValue).toBe(11000n);
      expect(n.difference).toBe(-4000n);
      // 750 fils of tax before, 550 after: the note carries -200.
      expect(n.vatOnDifference).toBe(-200n);
      expect(n.lines.map((l) => l.net)).toEqual([-4000n, 0n]);
      expect(n.lines.map((l) => l.vat)).toEqual([-200n, 0n]);
    });
  it("golden DL 62(1): under-charge needs a new tax invoice", () => {
    const n = adjustDocument(invoice, { b: F(7000) }, RATES);
    expect(n.kind).toBe("additional-invoice");
    expect(n.difference).toBe(2000n);
    expect(n.vatOnDifference).toBe(100n);
  });
  it("no change is no note", () => {
    const n = adjustDocument(invoice, {}, RATES);
    expect(n.kind).toBe("none");
    expect(n.vatOnDifference).toBe(0n);
  });
  it("full credit negates the invoice line by line (R07)", () => {
    const n = adjustDocument(invoice, { a: F(0), b: F(0) }, RATES);
    expect(n.lines.map((l) => l.net)).toEqual(
      invoice.lines.map((l) => ledgerNeg(l.net)));
    expect(n.lines.map((l) => l.vat)).toEqual(
      invoice.lines.map((l) => ledgerNeg(l.vat)));
  });
  it("the next note starts from the value the last one left", () => {
    const first = adjustDocument(invoice, { a: F(6000) }, RATES);
    const second = adjustDocument(first.corrected, { a: F(2000) }, RATES);
    expect(second.valueOnInvoice).toBe(11000n);
    expect(second.difference).toBe(-4000n);
    expect(second.unverified.map((u) => u.code))
      .toContain("CREDIT_NOTE_CHAIN_TEXT_PORTAL_ONLY");
    expect(first.unverified.map((u) => u.code))
      .not.toContain("CREDIT_NOTE_CHAIN_TEXT_PORTAL_ONLY");
    expect([invoice.notesApplied, first.corrected.notesApplied,
      second.corrected.notesApplied]).toEqual([0, 1, 2]);
    expect(adjustDocument(invoice, {}, RATES).corrected.notesApplied)
      .toBe(0);
  });
  it("cannot credit more than the supply", () => {
    expect(() => adjustDocument(invoice, { a: F(-1) }, RATES)).toThrow(
      expect.objectContaining({ code: "CREDIT_EXCEEDS_SUPPLY" }));
    const credit = adjustDocument(invoice, { a: F(0), b: F(0) }, RATES);
    const after = computeDocumentVat(credit.lines.map((l) => ({ id: l.id,
      net: l.net, treatment: l.treatment })), RATES);
    expect(() => adjustDocument(after, {}, RATES)).toThrow(
      expect.objectContaining({ code: "ADJUST_BASE_NEGATIVE" }));
  });
  it("refuses a correction that goes both ways, and unknown lines", () => {
    expect(() => adjustDocument(invoice, { a: F(1), b: F(9000) }, RATES))
      .toThrow(expect.objectContaining({ code: "MIXED_ADJUSTMENT" }));
    expect(() => adjustDocument(invoice, { zz: F(1) }, RATES)).toThrow(
      expect.objectContaining({ code: "UNKNOWN_LINE" }));
  });
});

describe("credit note properties", () => {
  const amounts = (lines: VatLineInput[]) => computeDocumentVat(lines, RATES);

  it("a full credit reverses the invoice exactly", () => {
    fc.assert(fc.property(linesArb, (lines) => {
      const inv = amounts(lines);
      const zero = Object.fromEntries(lines.map((l) => [l.id, F(0)]));
      const note = adjustDocument(inv, zero, RATES);
      inv.lines.forEach((l, i) => {
        expect(l.net + note.lines[i]!.net).toBe(0n);
        expect(l.vat + note.lines[i]!.vat).toBe(0n);
      });
      expect(note.difference).toBe(ledgerNeg(inv.netTotal));
    }));
  });
  it("invoice plus note equals the tax of the corrected value", () => {
    fc.assert(fc.property(linesArb, permille, (lines, pm) => {
      const inv = amounts(lines);
      const nets: Record<string, LedgerFils> = {};
      lines.forEach((l, i) => {
        nets[l.id] = F(l.net * BigInt(pm[i] ?? 0) / 1000n);
      });
      const note = adjustDocument(inv, nets, RATES);
      const all = ledgerSum(inv.lines.map((l) => l.vat));
      const after = ledgerSum(note.corrected.lines.map((l) => l.vat));
      expect(all + note.vatOnDifference).toBe(after);
      expect(ledgerSum(note.lines.map((l) => l.net)))
        .toBe(note.corrected.netTotal - inv.netTotal);
    }));
  });
  it("a chain of notes telescopes to the whole change", () => {
    fc.assert(fc.property(linesArb, permille, permille, (lines, p1, p2) => {
      const inv = amounts(lines);
      const step = (doc: typeof inv, pm: number[]) => {
        const nets: Record<string, LedgerFils> = {};
        doc.lines.forEach((l, i) => {
          nets[l.id] = F(l.net * BigInt(pm[i] ?? 0) / 1000n);
        });
        return adjustDocument(doc, nets, RATES);
      };
      const n1 = step(inv, p1);
      const n2 = step(n1.corrected, p2);
      const v = (d: typeof inv) => ledgerSum(d.lines.map((l) => l.vat));
      expect(v(inv) + n1.vatOnDifference + n2.vatOnDifference)
        .toBe(v(n2.corrected));
      expect(inv.netTotal + n1.difference + n2.difference)
        .toBe(n2.corrected.netTotal);
    }));
  });
});
