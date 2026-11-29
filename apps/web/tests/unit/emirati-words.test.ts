import { describe, expect, it } from "vitest";
import { AR, EN } from "../../src/emirati/words";
import { readWeb } from "../helpers/files";

/**
 * The words of the Emirati records, the rule view, Nafis and the
 * pension pages (LEDGER 24bt): the same keys and placeholders in both
 * languages, no claim that anyone complies, no "approved", no vendor
 * or "bank" noun, and the Arabic marked as awaiting native review.
 */
const en: Record<string, string> = EN;
const ar: Record<string, string> = AR;
const holes = (s: string): string[] => [...s.matchAll(/\{(\w+)\}/g)]
  .map((m) => m[1] ?? "").sort();

describe("Emirati words", () => {
  it("have the same keys in English and Arabic", () => {
    expect(Object.keys(ar).sort()).toEqual(Object.keys(en).sort());
  });

  it("have the same placeholders in each pair", () => {
    for (const k of Object.keys(en)) {
      expect([k, holes(ar[k] ?? "")]).toEqual([k, holes(en[k] ?? "")]);
    }
  });

  it("have no empty text, and Arabic is Arabic", () => {
    for (const [k, v] of Object.entries(ar)) {
      expect([k, v.trim().length > 0]).toEqual([k, true]);
      expect([k, /[؀-ۿ]/.test(v)]).toEqual([k, true]);
    }
  });

  it("make no claim of compliance, approval or lawfulness", () => {
    const text = Object.values(en).join("\n");
    expect(text).not.toMatch(/\bbank/i);
    expect(text).not.toMatch(/\bapprov/i);
    expect(text).not.toMatch(/keka/i);
    expect(text).not.toMatch(
      /\b(complies|compliant|in compliance|lawful|unlawful|legal advice)\b/i,
    );
    expect(text).not.toMatch(/\b(you|we|the company) (are|is) (not )?in\b/i);
  });

  it("leave the UAE-national pension as Not computed", () => {
    expect(en["up.lede"]).toContain("Not computed");
    const text = Object.values(en).join("\n");
    expect(text).not.toMatch(/pension (is )?computed/i);
  });

  it("mark the Arabic as awaiting native review, never reviewed", () => {
    const src = readWeb("src/emirati/words.ts");
    expect(src).toContain("NEEDS NATIVE REVIEW");
    expect(src).not.toMatch(/native speaker (has )?reviewed/i);
  });
});
