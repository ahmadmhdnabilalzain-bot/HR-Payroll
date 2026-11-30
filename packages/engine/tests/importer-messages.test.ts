import { describe, expect, it } from "vitest";
import { AR, EN, renderFinding } from "../src/importer";

const holes = (t: string): string[] =>
  [...t.matchAll(/\{(\w+)\}/g)].map((m) => m[1] ?? "").sort();

describe("import messages", () => {
  it("has the same keys in English and Arabic", () => {
    expect(Object.keys(AR).sort()).toEqual(Object.keys(EN).sort());
  });

  it("has the same placeholders in every pair", () => {
    for (const key of Object.keys(EN)) {
      expect(holes(AR[key] ?? ""), key).toEqual(holes(EN[key] ?? ""));
    }
  });

  it("never uses the word approved", () => {
    for (const t of Object.values(EN)) expect(t).not.toMatch(/approv/i);
  });

  it("fills params and falls back to the code for an unknown one", () => {
    expect(renderFinding("en", "IMPORT_NEGATIVE", { column: "Pay" }))
      .toBe("Pay cannot be negative.");
    expect(renderFinding("ar", "IMPORT_NEGATIVE", { column: "Pay" }))
      .toContain("Pay");
    expect(renderFinding("en", "NOPE")).toBe("NOPE");
  });
});
