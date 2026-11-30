import { describe, expect, it } from "vitest";
import { AR, EN } from "../../src/workflow/words";
import { readWeb } from "../helpers/files";

/**
 * The workflow builder's words: English and Arabic have the same keys
 * and placeholders, Arabic is Arabic, and nothing says "approved", a
 * bank, a compliance claim or an AI claim.
 */
const holes = (s: string): string[] => [...s.matchAll(/\{(\w+)\}/g)]
  .map((m) => m[1] ?? "").sort();

describe("workflow words", () => {
  it("has the same keys and placeholders in both languages", () => {
    expect(Object.keys(AR).sort()).toEqual(Object.keys(EN).sort());
    for (const k of Object.keys(EN) as (keyof typeof EN)[]) {
      expect([k, holes(AR[k])]).toEqual([k, holes(EN[k])]);
    }
  });

  it("has Arabic in every Arabic line", () => {
    for (const [k, v] of Object.entries(AR)) {
      expect([k, /[؀-ۿ]/.test(v)]).toEqual([k, true]);
    }
  });

  it("says nothing the screens must not", () => {
    const text = Object.values(EN).join("\n");
    expect(text).not.toMatch(/\bapprov|\bbank\b|keka|compliant|lawful/i);
    expect(text).not.toMatch(/\bAI\b|artificial|machine learning|smart/i);
    for (const f of ["src/workflow/audit.ts", "src/workflow/asks-hook.ts",
      "src/workflow/notes.ts"]) {
      expect([f, /approved/i.test(readWeb(f))]).toEqual([f, false]);
    }
  });

  it("marks the Arabic as awaiting native review", () => {
    expect(readWeb("src/workflow/words.ts")).toContain("NEEDS NATIVE REVIEW");
  });
});
