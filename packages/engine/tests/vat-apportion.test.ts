import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  actualUseTest,
  annualAdjustment,
  apportionConfigOn,
  INPUT_TAX_RATIO,
  selectApportionment,
  VALUE_OF_SUPPLIES,
  type ApportionConfig,
  type ApportionFigures,
  type ApportionmentStrategy,
} from "../src/index";
import { F } from "./vat-helpers";

const cfg = apportionConfigOn("2026-11-29");
const codes = (r: { unverified: readonly { code: string }[] }) =>
  r.unverified.map((u) => u.code);

const ratio = (num: number, den: number): ApportionFigures => ({
  method: "input-tax-ratio", deductionBearingInputVat: F(num),
  totalInputVat: F(den) });
const value = (t: number, a: number, xt = 0, xa = 0): ApportionFigures => ({
  method: "value-of-supplies", taxableSupplies: F(t), allSupplies: F(a),
  excludedFromTaxable: F(xt), excludedFromAll: F(xa) });

describe("configuration comes from the packs", () => {
  it("reads the date, the rounding and the threshold", () => {
    expect(cfg).toEqual({ valueOfSuppliesAfter: "2027-10-01",
      percentRounding: "HALF_UP", amountRounding: "HALF_UP",
      actualUseThresholdFils: 25_000_000n });
  });
});

describe("method choice by tax year start (ER 55(7); register SP02)", () => {
  it("the input-tax ratio until the first year after 1 Oct 2027", () => {
    expect(selectApportionment("2026-01-01", cfg).method)
      .toBe("input-tax-ratio");
    expect(selectApportionment("2027-10-01", cfg).method)
      .toBe("input-tax-ratio");
  });
  it("value of supplies from a year that commences after it", () => {
    expect(selectApportionment("2027-10-02", cfg).method)
      .toBe("value-of-supplies");
    expect(selectApportionment("2028-01-01", cfg).method)
      .toBe("value-of-supplies");
  });
  it("is pluggable: another strategy can join, ambiguity is refused", () => {
    const fixed: ApportionmentStrategy = { method: "fixed-prior-year",
      applies: () => true, propose: () => { throw new Error("unused"); } };
    expect(() => selectApportionment("2028-01-01", cfg,
      [INPUT_TAX_RATIO, VALUE_OF_SUPPLIES, fixed])).toThrow(
      expect.objectContaining({ code: "APPORTION_METHOD_UNRESOLVED" }));
    expect(selectApportionment("2028-01-01", cfg, [fixed]).method)
      .toBe("fixed-prior-year");
    expect(() => selectApportionment("2028-01-01", cfg, [])).toThrow(
      expect.objectContaining({ code: "APPORTION_METHOD_UNRESOLVED" }));
  });
});

describe("input-tax ratio (note 1.6, P5 5.1.3)", () => {
  it("golden: 30 of 100 on 1,000.00 proposes 300.00", () => {
    const p = INPUT_TAX_RATIO.propose(F(100000), ratio(30000, 100000), cfg);
    expect(p).toMatchObject({ status: "proposed", wholePercent: null,
      proposedShare: 30000n, remainder: 70000n });
    expect(codes(p)).toEqual(["APPORTION_INPUT_RATIO_FORMULA_SECONDARY",
      "APPORTION_ROUNDING_NOT_STATED", "APPORTION_DENOMINATOR_UNRESOLVED"]);
  });
  it("is not rounded to a whole percent (that text is the later one)",
    () => {
      const p = INPUT_TAX_RATIO.propose(F(100000), ratio(3333, 10000), cfg);
      expect(p.proposedShare).toBe(33330n);
    });
  it("an empty denominator proposes nothing", () => {
    const p = INPUT_TAX_RATIO.propose(F(100000), ratio(0, 0), cfg);
    expect(p.proposedShare).toBe(0n);
    expect(p.remainder).toBe(100000n);
  });
  it("refuses a ratio above one, negative figures, wrong method", () => {
    expect(() => INPUT_TAX_RATIO.propose(F(1), ratio(11, 10), cfg))
      .toThrow(expect.objectContaining({ code: "APPORTION_RATIO_INVALID" }));
    expect(() => INPUT_TAX_RATIO.propose(F(1), ratio(-1, 10), cfg))
      .toThrow(expect.objectContaining({ code: "APPORTION_RATIO_INVALID" }));
    expect(() => INPUT_TAX_RATIO.propose(F(1), value(1, 2), cfg)).toThrow(
      expect.objectContaining({ code: "APPORTION_FIGURES_MISMATCH" }));
  });
});

describe("value of supplies (ER 55(7)(a)-(d), later text)", () => {
  it("golden R15: 0.4 percent rounds to 0, 0.5 percent to 1", () => {
    const low = VALUE_OF_SUPPLIES.propose(F(100000), value(4000, 1000000),
      cfg);
    expect(low).toMatchObject({ wholePercent: 0n, proposedShare: 0n });
    const edge = VALUE_OF_SUPPLIES.propose(F(100000), value(5000, 1000000),
      cfg);
    expect(edge).toMatchObject({ wholePercent: 1n, proposedShare: 1000n });
  });
  it("capital-asset supplies and RC receipts leave the percentage", () => {
    const p = VALUE_OF_SUPPLIES.propose(F(90000),
      value(600000, 1000000, 100000, 100000), cfg);
    // 500,000 / 900,000 = 55.6 percent, whole 56; 56% of 900.00 = 504.00.
    expect(p).toMatchObject({ numerator: 500000n, denominator: 900000n,
      wholePercent: 56n, proposedShare: 50400n, remainder: 39600n });
  });
  it("flags the future-text commencement and the open denominator", () => {
    const p = VALUE_OF_SUPPLIES.propose(F(1), value(1, 2), cfg);
    expect(codes(p)).toEqual(expect.arrayContaining([
      "APPORTION_FUTURE_TEXT_COMMENCEMENT",
      "APPORTION_DENOMINATOR_UNRESOLVED", "ROUNDING_TIE_CONVENTION"]));
  });
  it("proposed share plus remainder is the residual, always", () => {
    fc.assert(fc.property(
      fc.bigInt({ min: -(10n ** 10n), max: 10n ** 10n }),
      fc.bigInt({ min: 0n, max: 10n ** 9n }),
      fc.bigInt({ min: 0n, max: 10n ** 9n }),
      (residual, a, b) => {
        const [num, den] = a <= b ? [a, b] : [b, a];
        const c: ApportionConfig = cfg;
        const v = VALUE_OF_SUPPLIES.propose(F(residual), value(
          Number(num), Number(den)), c);
        expect(v.proposedShare + v.remainder).toBe(residual);
        expect(v.wholePercent! >= 0n && v.wholePercent! <= 100n).toBe(true);
        const r = INPUT_TAX_RATIO.propose(F(residual), ratio(Number(num),
          Number(den)), c);
        expect(r.proposedShare + r.remainder).toBe(residual);
      }));
  });
});

describe("annual adjustment and actual-use test (ER 55(9)-(11))", () => {
  it("the annual share against the shares taken in the periods", () => {
    const a = annualAdjustment([F(100), F(200), F(300)], F(700));
    expect(a.adjustment).toBe(100n);
    expect(codes(a)).toEqual(["APPORTION_ANNUAL_TEXT_COMMENCEMENT"]);
  });
  it("adjusts only when the difference exceeds the threshold", () => {
    const at = actualUseTest(F(0), F(25_000_000), cfg);
    expect(at).toMatchObject({ exceedsThreshold: false, adjustment: 0n });
    const over = actualUseTest(F(0), F(25_000_001), cfg);
    expect(over).toMatchObject({ exceedsThreshold: true,
      adjustment: 25_000_001n });
    const under = actualUseTest(F(30_000_000), F(0), cfg);
    expect(under).toMatchObject({ exceedsThreshold: true,
      adjustment: -30_000_000n });
  });
});
