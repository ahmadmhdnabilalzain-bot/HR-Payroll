import { describe, expect, it } from "vitest";
import { EngineError } from "../src/errors";
import {
  describe as say, loadFormulaParams, PAYFORMULA_AR, PAYFORMULA_EN,
  PAYFORMULA_PACKS,
} from "../src/payformula";

const holes = (s: string): string[] =>
  [...(s.match(/\{\w+\}/g) ?? [])].sort();

describe("payformula rule pack", () => {
  it("states each value with a status and a source", () => {
    const p = PAYFORMULA_PACKS[0]!;
    for (const [key, v] of Object.entries(p.params)) {
      if (v.status === "unsourced") expect([key, v.value]).toEqual([key, null]);
      else expect(v.source, key).not.toBeNull();
    }
    expect(p.params.restDayWeekday?.status).toBe("unsourced");
    expect(p.params.workingDaysBasis?.status).toBe("unsourced");
  });

  it("loads the formula limit with its trace rules", () => {
    const params = loadFormulaParams("2026-10-01");
    expect(params.maxLength).toBe(300);
    expect(params.rules).toHaveLength(4);
  });

  it("refuses a rounding mode the engine does not run", () => {
    expect(() => loadFormulaParams("2026-10-01", { roundingMode: "DOWN" }))
      .toThrow(EngineError);
  });

  it("refuses a date before the pack", () => {
    expect(() => loadFormulaParams("2025-01-01")).toThrow(/no rule pack/);
  });
});

describe("payformula messages", () => {
  it("has the same keys and placeholders in English and Arabic", () => {
    expect(Object.keys(PAYFORMULA_AR).sort())
      .toEqual(Object.keys(PAYFORMULA_EN).sort());
    for (const k of Object.keys(PAYFORMULA_EN)) {
      expect(holes(PAYFORMULA_AR[k]!), k).toEqual(holes(PAYFORMULA_EN[k]!));
    }
  });

  it("never says approved in Arabic and fills placeholders", () => {
    expect(Object.values(PAYFORMULA_AR).join(" ")).not.toMatch(/approved/i);
    expect(say(PAYFORMULA_EN, "FORMULA_UNKNOWN_NAME", { name: "BONUS" }))
      .toBe("BONUS is not a known element code or value.");
  });
});
