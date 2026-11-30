import { describe, expect, it } from "vitest";
import { AR, EN, sayIn } from "../../src/pro/words";
import { readWeb } from "../helpers/files";

/**
 * The words the PRO transaction adds: English and Arabic have the same
 * keys and placeholders, the Arabic is Arabic and marked for native
 * review, and nothing says "approved" or claims a paper or document is
 * valid or accepted by an authority.
 */
const holes = (s: string): string[] => [...s.matchAll(/\{(\w+)\}/g)]
  .map((m) => m[1] ?? "").sort();

describe("PRO transaction words", () => {
  it("has the same keys in English and Arabic", () => {
    expect(Object.keys(AR).sort()).toEqual(Object.keys(EN).sort());
  });

  it("has the same placeholders in each pair", () => {
    for (const k of Object.keys(EN) as (keyof typeof EN)[]) {
      expect([k, holes(AR[k])]).toEqual([k, holes(EN[k])]);
    }
  });

  it("has no empty text, and the Arabic is Arabic", () => {
    for (const [k, v] of Object.entries(AR)) {
      expect([k, /[؀-ۿ]/.test(v)]).toEqual([k, true]);
    }
    for (const [k, v] of Object.entries(EN)) {
      expect([k, v.trim().length > 0]).toEqual([k, true]);
    }
  });

  it("says nothing the screens must not", () => {
    const text = Object.values(EN).join("\n");
    expect(text).not.toMatch(/\bapprov/i);
    expect(text).not.toMatch(/keka|compliant|certif|lawful|legal|valid/i);
    expect(text).not.toMatch(/\bAED\b|\d,\d{3}/);
  });

  it("fills placeholders and falls back to the key", () => {
    expect(sayIn("en")("pay.paidBy", { how: "cheque", day: "1 May" }))
      .toBe("Paid by cheque on 1 May");
    expect(sayIn("en")("fin.sameHr")).toMatch(/different person/);
  });

  it("marks the Arabic as awaiting native review", () => {
    expect(readWeb("src/pro/words.ts")).toContain("NEEDS NATIVE REVIEW");
  });
});
