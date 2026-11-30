import { describe, expect, it } from "vitest";
import { AR, EN, sayIn } from "../../src/payrun/corr/words";
import { refusalIn } from "../../src/payrun/corr/useCorr";
import { readWeb } from "../helpers/files";

/**
 * The words of the pay-run corrections: English and Arabic have the
 * same keys and placeholders, nothing says "approved", "bank" or that a
 * file was accepted, the wording of 24az is there, and every refusal
 * code the screens show has a text in both languages.
 */
const holes = (s: string): string[] => [...s.matchAll(/\{(\w+)\}/g)]
  .map((m) => m[1] ?? "").sort();

describe("pay correction words", () => {
  it("has the same keys and placeholders in English and Arabic", () => {
    expect(Object.keys(AR).sort()).toEqual(Object.keys(EN).sort());
    for (const k of Object.keys(EN) as (keyof typeof EN)[]) {
      expect([k, holes(AR[k])]).toEqual([k, holes(EN[k])]);
    }
  });

  it("has no empty text, and the Arabic is Arabic", () => {
    for (const [k, v] of Object.entries(AR)) {
      expect([k, /[؀-ۿ]/.test(v)]).toEqual([k, true]);
    }
  });

  it("says nothing the screens must not", () => {
    const text = Object.values(EN).join("\n");
    expect(text).not.toMatch(/\bbank/i);
    expect(text).not.toMatch(/approv/i);
    expect(text).not.toMatch(/complian|certif|accepted by|authority/i);
    expect(readWeb("src/payrun/corr/words.ts"))
      .toContain("NEEDS NATIVE REVIEW");
  });

  it("says no recall once a file exists, a correction instead", () => {
    expect(sayIn("en")("norecall.title")).toBe("No recall once a file " +
      "exists");
    expect(sayIn("en")("norecall.body")).toContain("is a correction");
    expect(sayIn("ar")("norecall.body")).toContain("تصحيح");
  });

  it("has an English and an Arabic text for each refusal shown", () => {
    for (const code of ["CORRECTION_FILE_ISSUED", "PAY_CORRECTION_NOT_DRAFT",
      "PAY_CORRECTION_PERSON_NOT_IN_RUN", "SOD_VIOLATION", "MFA_REQUIRED",
      "FORBIDDEN", "RUN_NOT_APPROVED", "VALIDATION_FAILED"]) {
      for (const lang of ["en", "ar"] as const) {
        const text = refusalIn(lang, code);
        expect([code, lang, text.length > 3]).toEqual([code, lang, true]);
        expect(text).not.toBe(refusalIn(lang, "NO_SUCH_CODE_XYZ"));
      }
    }
  });
});
