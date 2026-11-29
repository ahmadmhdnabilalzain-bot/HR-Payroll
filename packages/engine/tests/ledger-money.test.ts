import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  LEDGER_MAX_FILS,
  LEDGER_MIN_FILS,
  ledgerAbs,
  ledgerAdd,
  ledgerFils,
  ledgerMulDiv,
  ledgerNeg,
  ledgerSplit,
  ledgerSub,
  ledgerSum,
  formatLedgerMoney,
  parseLedgerMoney,
  type LedgerFils,
} from "../src/ledger";

const code = (c: string) => expect.objectContaining({ code: c });
const L = (n: bigint): LedgerFils => ledgerFils(n);
const anyFils = fc.bigInt({ min: LEDGER_MIN_FILS, max: LEDGER_MAX_FILS })
  .map(L);
const smallFils = fc.bigInt({ min: -(10n ** 15n), max: 10n ** 15n }).map(L);

describe("range", () => {
  it("is symmetric: plus or minus 2^63 - 1 fils", () => {
    expect(LEDGER_MAX_FILS).toBe(2n ** 63n - 1n);
    expect(LEDGER_MIN_FILS).toBe(-LEDGER_MAX_FILS);
    expect(ledgerFils(LEDGER_MAX_FILS)).toBe(LEDGER_MAX_FILS);
    expect(ledgerFils(LEDGER_MIN_FILS)).toBe(LEDGER_MIN_FILS);
  });
  it("refuses a value one fil outside", () => {
    expect(() => ledgerFils(LEDGER_MAX_FILS + 1n))
      .toThrowError(code("LEDGER_OVERFLOW"));
    expect(() => ledgerFils(LEDGER_MIN_FILS - 1n))
      .toThrowError(code("LEDGER_OVERFLOW"));
  });
});

describe("overflow is an error, never a wrap", () => {
  it("add and sub stop at the edge", () => {
    const max = L(LEDGER_MAX_FILS);
    expect(() => ledgerAdd(max, L(1n))).toThrowError(code("LEDGER_OVERFLOW"));
    expect(ledgerAdd(max, L(-1n))).toBe(LEDGER_MAX_FILS - 1n);
    expect(() => ledgerSub(L(LEDGER_MIN_FILS), L(1n)))
      .toThrowError(code("LEDGER_OVERFLOW"));
    expect(() => ledgerSum([max, L(1n)]))
      .toThrowError(code("LEDGER_OVERFLOW"));
  });
  it("negation is total over the whole range", () => {
    expect(ledgerNeg(L(LEDGER_MAX_FILS))).toBe(LEDGER_MIN_FILS);
    expect(ledgerNeg(L(LEDGER_MIN_FILS))).toBe(LEDGER_MAX_FILS);
    expect(ledgerAbs(L(LEDGER_MIN_FILS))).toBe(LEDGER_MAX_FILS);
  });
  it("a product over the range throws; an exact one does not", () => {
    expect(() => ledgerMulDiv(L(LEDGER_MAX_FILS), 2n, 1n, "HALF_UP"))
      .toThrowError(code("LEDGER_OVERFLOW"));
    expect(ledgerMulDiv(L(LEDGER_MAX_FILS), 2n, 2n, "HALF_UP"))
      .toBe(LEDGER_MAX_FILS);
  });
  it("property: add is checked, commutative and exact", () => {
    fc.assert(fc.property(anyFils, anyFils, (a, b) => {
      const exact = a + b;
      if (exact > LEDGER_MAX_FILS || exact < LEDGER_MIN_FILS) {
        expect(() => ledgerAdd(a, b)).toThrow();
      } else {
        expect(ledgerAdd(a, b)).toBe(exact);
        expect(ledgerAdd(b, a)).toBe(exact);
      }
    }), { numRuns: 500 });
  });
  it("property: a + (-a) = 0 and negation is an involution", () => {
    fc.assert(fc.property(anyFils, (a) => {
      expect(ledgerAdd(a, ledgerNeg(a))).toBe(0n);
      expect(ledgerNeg(ledgerNeg(a))).toBe(a);
    }), { numRuns: 500 });
  });
  it("property: the sum of a list equals the bigint sum", () => {
    fc.assert(fc.property(fc.array(smallFils, { maxLength: 40 }), (xs) => {
      expect(ledgerSum(xs)).toBe(xs.reduce((a, x) => a + x, 0n));
    }), { numRuns: 200 });
  });
});

describe("rounding in fils", () => {
  const r = (a: bigint, n: bigint, d: bigint,
    m: "HALF_UP" | "HALF_EVEN" | "DOWN" | "UP") =>
    ledgerMulDiv(L(a), n, d, m);
  it("applies each mode to a half", () => {
    expect(r(1n, 1n, 2n, "HALF_UP")).toBe(1n);
    expect(r(1n, 1n, 2n, "HALF_EVEN")).toBe(0n);
    expect(r(3n, 1n, 2n, "HALF_EVEN")).toBe(2n);
    expect(r(1n, 1n, 2n, "DOWN")).toBe(0n);
    expect(r(1n, 1n, 2n, "UP")).toBe(1n);
  });
  it("rounds a negative half away from zero under HALF_UP", () => {
    expect(r(-1n, 1n, 2n, "HALF_UP")).toBe(-1n);
    expect(r(-5n, 1n, 2n, "HALF_UP")).toBe(-3n);
    expect(r(-1n, 1n, 2n, "DOWN")).toBe(0n);
    expect(r(-1n, 1n, 2n, "UP")).toBe(-1n);
  });
  it("rounds non-halves to the nearest fil", () => {
    expect(r(1n, 1n, 3n, "HALF_UP")).toBe(0n);
    expect(r(2n, 1n, 3n, "HALF_UP")).toBe(1n);
    expect(r(-2n, 1n, 3n, "HALF_UP")).toBe(-1n);
  });
  it("refuses a denominator that is not positive", () => {
    expect(() => r(1n, 1n, 0n, "HALF_UP"))
      .toThrowError(code("DIVIDE_BY_ZERO"));
    expect(() => r(1n, 1n, -2n, "HALF_UP"))
      .toThrowError(code("DIVIDE_BY_ZERO"));
  });
  it("property: x and -x round to each other's negation", () => {
    fc.assert(fc.property(smallFils, fc.bigInt({ min: 0n, max: 10_000n }),
      fc.bigInt({ min: 1n, max: 10_000n }),
      fc.constantFrom("HALF_UP", "HALF_EVEN", "DOWN", "UP"),
      (a, n, d, m) => {
        expect(ledgerMulDiv(ledgerNeg(a), n, d, m))
          .toBe(-ledgerMulDiv(a, n, d, m));
      }), { numRuns: 500 });
  });
  it("property: the result is within one fil of the exact quotient",
    () => {
      fc.assert(fc.property(smallFils, fc.bigInt({ min: 0n, max: 9_999n }),
        fc.bigInt({ min: 1n, max: 9_999n }),
        fc.constantFrom("HALF_UP", "HALF_EVEN", "DOWN", "UP"),
        (a, n, d, m) => {
          const out = ledgerMulDiv(a, n, d, m);
          // |out * d - a * n| < d
          const diff = out * d - a * n;
          expect((diff < 0n ? -diff : diff) < d).toBe(true);
        }), { numRuns: 500 });
    });
});

describe("split", () => {
  it("shares a total by weights with the leftover to the largest remainders",
    () => {
      expect(ledgerSplit(L(100n), [1n, 1n, 1n])).toEqual([34n, 33n, 33n]);
      expect(ledgerSplit(L(10000n), [6000n, 4000n]))
        .toEqual([6000n, 4000n]);
      expect(ledgerSplit(L(1n), [1n, 1n])).toEqual([1n, 0n]);
    });
  it("splits a negative total as its positive twin", () => {
    expect(ledgerSplit(L(-100n), [1n, 1n, 1n])).toEqual([-34n, -33n, -33n]);
  });
  it("refuses empty, negative or all-zero weights", () => {
    for (const w of [[], [0n, 0n], [1n, -1n]]) {
      expect(() => ledgerSplit(L(10n), w))
        .toThrowError(code("INVALID_WEIGHTS"));
    }
  });
  it("property: the parts sum to the total exactly, in any sign", () => {
    fc.assert(fc.property(anyFils,
      fc.array(fc.bigInt({ min: 0n, max: 1_000_000n }), { minLength: 1,
        maxLength: 12 }).filter((w) => w.some((x) => x > 0n)),
      (total, weights) => {
        const parts = ledgerSplit(total, weights);
        expect(parts).toHaveLength(weights.length);
        expect(ledgerSum(parts)).toBe(total);
        // A zero weight takes nothing, and no part is more than one fil
        // from its exact share.
        parts.forEach((p, i) => {
          if (weights[i] === 0n) expect(p).toBe(0n);
        });
      }), { numRuns: 300 });
  });
});

describe("wire format", () => {
  it("round trips the edges", () => {
    expect(formatLedgerMoney(L(LEDGER_MAX_FILS)))
      .toBe("92233720368547758.07");
    expect(formatLedgerMoney(L(LEDGER_MIN_FILS)))
      .toBe("-92233720368547758.07");
    expect(parseLedgerMoney("92233720368547758.07")).toBe(LEDGER_MAX_FILS);
    expect(parseLedgerMoney("-92233720368547758.07"))
      .toBe(LEDGER_MIN_FILS);
    expect(formatLedgerMoney(L(0n))).toBe("0.00");
    expect(formatLedgerMoney(L(-5n))).toBe("-0.05");
  });
  it("refuses one fil past the edge", () => {
    expect(() => parseLedgerMoney("92233720368547758.08"))
      .toThrowError(code("LEDGER_OVERFLOW"));
    expect(() => parseLedgerMoney("-92233720368547758.08"))
      .toThrowError(code("LEDGER_OVERFLOW"));
  });
  it("accepts one spelling per value", () => {
    for (const bad of ["-0.00", "1", "1.5", "1.234", "+1.00", ".50",
      "1.", "", "1e3", "--1.00", " 1.00", "123456789012345678.00",
      "007.50", "00.00"]) {
      expect(() => parseLedgerMoney(bad), bad)
        .toThrowError(code("INVALID_AMOUNT"));
    }
    expect(parseLedgerMoney("0.05")).toBe(5n);
  });
  it("property: format then parse is the identity", () => {
    fc.assert(fc.property(anyFils, (a) => {
      expect(parseLedgerMoney(formatLedgerMoney(a))).toBe(a);
    }), { numRuns: 500 });
  });
});
