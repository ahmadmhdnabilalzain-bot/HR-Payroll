import { describe, expect, it } from "vitest";
import { BLOCKED_REASON_CODES } from "../../src/api/contract";
import { ar } from "../../src/i18n/ar";
import { en } from "../../src/i18n/en";
import { flatten } from "../../src/i18n/t";

const EN = flatten(en);
const AR = flatten(ar);

describe("month-end blocked reasons have words", () => {
  it("every code has an English and an Arabic text", () => {
    for (const c of BLOCKED_REASON_CODES) {
      expect(EN[`errors.BLOCKED_${c}`], c).toBeTypeOf("string");
      expect(AR[`errors.BLOCKED_${c}`], c).toBeTypeOf("string");
    }
  });

  it("the texts name no figure and never say approved", () => {
    for (const c of BLOCKED_REASON_CODES) {
      for (const m of [EN, AR]) {
        const text = String(m[`errors.BLOCKED_${c}`]);
        expect(text, c).not.toMatch(/\d/);
        expect(text.toLowerCase(), c).not.toContain("approved");
      }
    }
  });
});
