import { ledgerMoneyFils } from "@payroll/contract";
import { parseLedgerMoney } from "@payroll/engine";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { signedWire } from "../src/ledger/month-end-read";

const MAX = 9_223_372_036_854_775_807n;

/**
 * The signed wire text of a month-end figure (a tie-out difference, an
 * actuarial adjustment) is exact: fils in, the same fils out, with no
 * floating point anywhere, and zero has one spelling.
 */
describe("signed month-end amounts on the wire", () => {
  const table: [bigint, string][] = [
    [0n, "0.00"], [1n, "0.01"], [-1n, "-0.01"], [99n, "0.99"],
    [100n, "1.00"], [-100n, "-1.00"], [4_500_000n, "45000.00"],
    [-4_500_001n, "-45000.01"], [MAX, "92233720368547758.07"],
    [-MAX, "-92233720368547758.07"],
  ];
  for (const [fils, text] of table) {
    it(`${fils} fils is ${text}`, () => {
      expect(signedWire(fils)).toBe(text);
      expect(ledgerMoneyFils(text)).toBe(fils);
      expect(parseLedgerMoney(text)).toBe(fils);
    });
  }

  it("never produces minus zero, and round trips any 64-bit figure", () => {
    fc.assert(fc.property(fc.bigInt({ min: -MAX, max: MAX }), (f) => {
      const text = signedWire(f);
      expect(text).not.toBe("-0.00");
      expect(ledgerMoneyFils(text)).toBe(f);
      expect(parseLedgerMoney(text)).toBe(f);
    }), { numRuns: 500 });
  });

  it("refuses a figure outside 64 bits instead of wrapping it", () => {
    expect(() => signedWire(MAX + 1n)).toThrow();
    expect(() => signedWire(-MAX - 1n)).toThrow();
  });
});
