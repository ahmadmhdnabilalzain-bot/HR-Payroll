import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  computeLedgerVat201,
  computeVat201,
  EMIRATES,
  fils,
  type DecidedTreatment,
  type Emirate,
  type LedgerVat201,
  type PostedVatLine,
  type Vat201,
  type Vat201Doc,
  type VatTreatment,
} from "../src/index";
import { F } from "./vat-helpers";

/**
 * Differential test (advisor gate): the ledger aggregator must give the
 * same boxes as `computeVat201` on the same non-negative documents,
 * credit notes entering as negative lines. Spec 3.7 says reuse; this
 * pins the second function to the first.
 */
const OLD: [VatTreatment, DecidedTreatment][] = [["standard", "standard"],
  ["zero-rated", "zero"], ["exempt", "exempt"],
  ["out-of-scope", "out-of-scope"], ["reverse-charge", "reverse-charge"]];

interface Row {
  direction: "sale" | "purchase";
  credit: boolean;
  kind: number;
  emirate: Emirate | null;
  net: bigint;
  vat: bigint;
  claimed: bigint | null;
}

const row: fc.Arbitrary<Row> = fc.record({
  direction: fc.constantFrom("sale", "purchase"),
  credit: fc.boolean(),
  kind: fc.integer({ min: 0, max: OLD.length - 1 }),
  emirate: fc.option(fc.constantFrom(...EMIRATES), { nil: null }),
  net: fc.bigInt({ min: 0n, max: 1_000_000_000n }),
  vat: fc.oneof(fc.constant(0n), fc.bigInt({ min: 0n, max: 100_000_000n })),
  claimed: fc.option(fc.bigInt({ min: 0n, max: 120_000_000n }),
    { nil: null }),
});

function oldDoc(r: Row, i: number): Vat201Doc {
  return { id: `d${i}`, direction: r.direction,
    kind: r.credit ? "credit-note" : "tax-invoice",
    treatment: OLD[r.kind]![0], emirate: r.emirate, net: fils(r.net),
    vat: fils(r.vat), correctsPeriodStart: null,
    claimedVat: r.direction === "purchase" && r.claimed !== null
      ? fils(r.claimed) : null };
}

function newLine(r: Row, i: number): PostedVatLine {
  const sign = r.credit ? -1n : 1n;
  const claimed = r.direction === "purchase" ? r.claimed : null;
  return { id: `d${i}`, direction: r.direction,
    treatment: OLD[r.kind]![1], emirate: r.emirate, net: F(sign * r.net),
    vat: F(sign * r.vat), intraTaxGroup: false,
    decidedInputVat: claimed === null ? null : F(sign * claimed) };
}

const none = { kind: "none" } as const;
const base = { periodStart: "2026-10-01", periodEnd: "2026-12-31" };

function problemKeys(r: Vat201 | LedgerVat201): string[] {
  const ps = r.problems as { code: string; box: string | null }[];
  const rename = (c: string) => c === "CLAIMED_EXCEEDS_VAT"
    ? "DECIDED_EXCEEDS_VAT" : c === "CLAIMED_ON_UNTAXED"
      ? "DECIDED_ON_UNTAXED" : c;
  return ps.map((p) => `${rename(p.code)}|${p.box ?? ""}`).sort();
}

const same = (a: bigint | null, b: bigint | null) => expect(b).toBe(a);

function sameFigure(
  a: { amount: bigint | null; vat: bigint | null;
    adjustment: bigint | null },
  b: { amount: bigint | null; vat: bigint | null;
    adjustment: bigint | null }): void {
  same(a.amount, b.amount);
  same(a.vat, b.vat);
  same(a.adjustment, b.adjustment);
}

describe("computeLedgerVat201 against computeVat201", () => {
  it("gives the same boxes, totals and problems on any documents", () => {
    fc.assert(fc.property(fc.array(row, { maxLength: 8 }), (rows) => {
      const adj = { "1:AZ": fils(7n), "3": fils(2n), "9": fils(3n),
        "10": fils(1n) };
      const old = computeVat201({ ...base, documents: rows.map(oldDoc),
        box2: none, box6: none, box7: none, adjustments: adj,
        refundRequested: true }).value;
      const ledger = computeLedgerVat201({ ...base,
        lines: rows.map(newLine), box2: none, box6: none, box7: none,
        adjustments: { "1:AZ": F(7), "3": F(2), "9": F(3), "10": F(1) },
        refundRequested: true });
      expect(ledger.completeness).toBe(old.status);
      expect(problemKeys(ledger)).toEqual(problemKeys(old));
      for (const e of EMIRATES) sameFigure(old.box1[e], ledger.box1[e]);
      for (const k of ["3", "4", "5", "8", "9", "10", "11"] as const) {
        sameFigure(old.boxes[k], ledger.boxes[k]);
      }
      same(old.box12, ledger.box12);
      same(old.box13, ledger.box13);
      same(old.box14, ledger.box14);
      expect(ledger.box15).toBe(old.box15);
    }), { numRuns: 300 });
  });

  it("a decided figure of zero keeps Box 9 at amount, zero tax", () => {
    const d: Row = { direction: "purchase", credit: false, kind: 0,
      emirate: null, net: 1000n, vat: 50n, claimed: 0n };
    const old = computeVat201({ ...base, documents: [oldDoc(d, 0)],
      box2: none, box6: none, box7: none, adjustments: {},
      refundRequested: false }).value;
    const ledger = computeLedgerVat201({ ...base, lines: [newLine(d, 0)],
      box2: none, box6: none, box7: none, adjustments: {},
      refundRequested: false });
    expect(ledger.boxes["9"]).toEqual(old.boxes["9"]);
    expect(ledger.boxes["9"]).toMatchObject({ amount: 1000n, vat: 0n });
  });
});
