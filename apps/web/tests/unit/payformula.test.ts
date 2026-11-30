import { describe, expect, it } from "vitest";
import {
  FORMULA_DEFAULT, formulaPolicyOf, PAYFORMULA_INITIAL, reducePayFormula,
} from "../../src/payformula/state";

describe("formula pay elements policy slice", () => {
  it("starts off, so every figure is as before", () => {
    expect(FORMULA_DEFAULT).toBe("off");
    expect(formulaPolicyOf(PAYFORMULA_INITIAL)).toBe("off");
  });

  it("keeps every version, newest last", () => {
    const on = reducePayFormula(PAYFORMULA_INITIAL, { type:
      "payformula-policy", by: "hr", on: "2026-11-30", value: "on" });
    const off = reducePayFormula(on, { type: "payformula-policy",
      by: "hr", on: "2026-12-01", value: "off" });
    expect(formulaPolicyOf(on)).toBe("on");
    expect(formulaPolicyOf(off)).toBe("off");
    expect(off.formulaPolicy.map((v) => v.version)).toEqual([1, 2]);
    expect(PAYFORMULA_INITIAL.formulaPolicy).toEqual([]);
  });
});
