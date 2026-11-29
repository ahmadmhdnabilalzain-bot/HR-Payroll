import {
  LEDGER_MONEY_MAX_FILS,
  LEDGER_MONEY_MIN_FILS,
  LedgerMoney,
  Money,
  MONEY_MAX_FILS,
  ledgerMoneyFils,
} from "@payroll/contract";
import {
  LEDGER_MAX_FILS,
  LEDGER_MIN_FILS,
  formatLedgerMoney,
  ledgerFils,
  parseLedgerMoney,
} from "@payroll/engine";
import fc from "fast-check";
import { describe, expect, it } from "vitest";

/**
 * The contract holds zod only, so `LedgerMoney`'s bound is written there
 * and again in the engine. These tests keep the two equal, and keep
 * `Money` (pay and claims) untouched.
 */
describe("LedgerMoney: contract and engine agree", () => {
  it("the bounds are the same constants", () => {
    expect(LEDGER_MONEY_MAX_FILS).toBe(LEDGER_MAX_FILS);
    expect(LEDGER_MONEY_MIN_FILS).toBe(LEDGER_MIN_FILS);
  });

  it("the edges, one past them and the spellings agree", () => {
    for (const text of ["92233720368547758.07", "-92233720368547758.07",
      "92233720368547758.08", "-92233720368547758.08", "0.00", "-0.00",
      "-0.01", "007.00", "1.5", "", "99999999999999999.99"]) {
      const wire = LedgerMoney.safeParse(text).success;
      let engine = true;
      try {
        parseLedgerMoney(text);
      } catch {
        engine = false;
      }
      expect(wire, text).toBe(engine);
    }
  });

  it("property: every in-range value round trips through both", () => {
    fc.assert(fc.property(
      fc.bigInt({ min: LEDGER_MIN_FILS, max: LEDGER_MAX_FILS }), (n) => {
        const text = formatLedgerMoney(ledgerFils(n));
        expect(LedgerMoney.safeParse(text).success).toBe(true);
        expect(ledgerMoneyFils(text)).toBe(n);
        expect(parseLedgerMoney(text)).toBe(n);
      }), { numRuns: 500 });
  });

  it("property: arbitrary text is accepted by both or by neither", () => {
    const digits = fc.stringMatching(/^-?[0-9]{0,19}(\.[0-9]{0,3})?$/);
    fc.assert(fc.property(digits, (text) => {
      let engine = true;
      try {
        parseLedgerMoney(text);
      } catch {
        engine = false;
      }
      expect(LedgerMoney.safeParse(text).success).toBe(engine);
    }), { numRuns: 1000 });
  });

  it("Money is left alone: non-negative and capped at 999,999,999.99",
    () => {
      expect(Money.safeParse("999999999.99").success).toBe(true);
      expect(Money.safeParse("1000000000.00").success).toBe(false);
      expect(Money.safeParse("-1.00").success).toBe(false);
      expect(MONEY_MAX_FILS).toBe(99_999_999_999n);
    });
});
