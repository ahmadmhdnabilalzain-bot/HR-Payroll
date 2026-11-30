import { describe, expect, it } from "vitest";
import {
  AGGREGATES, AR, EN, FILTER_OPS, measureHeading, sayError,
} from "../src/analysis";

const holes = (t: string): string[] =>
  [...t.matchAll(/\{(\w+)\}/g)].map((m) => m[1] ?? "").sort();

describe("analysis messages", () => {
  it("English and Arabic have the same keys", () => {
    expect(Object.keys(AR).sort()).toEqual(Object.keys(EN).sort());
  });

  it("every key has the same placeholders in both languages", () => {
    for (const k of Object.keys(EN)) {
      expect(holes(AR[k] ?? "")).toEqual(holes(EN[k] ?? ""));
    }
  });

  it("covers every aggregate and every filter operator", () => {
    for (const a of AGGREGATES) expect(EN[`agg.${a}`]).toBeDefined();
    for (const o of FILTER_OPS) expect(EN[`op.${o}`]).toBeDefined();
  });

  it("Arabic never uses the word approved", () => {
    for (const v of Object.values(AR)) expect(v).not.toMatch(/approved/i);
  });

  it("fills placeholders and falls back to the code", () => {
    expect(sayError("ANALYSIS_BAD_NUMBER", { column: "Days" }, "en"))
      .toBe("Filter on Days: enter a number.");
    expect(sayError("ANALYSIS_BAD_NUMBER", { column: "Days" }, "ar"))
      .toContain("Days");
    expect(sayError("SOMETHING_ELSE", {}, "en")).toBe("SOMETHING_ELSE");
  });

  it("words a measure heading", () => {
    expect(measureHeading("sum", "total", "en", false)).toBe("Total total");
    expect(measureHeading("count", "number", "en", true)).toBe("Count");
    expect(measureHeading("count", "number", "en", false))
      .toBe("Count number");
  });
});
