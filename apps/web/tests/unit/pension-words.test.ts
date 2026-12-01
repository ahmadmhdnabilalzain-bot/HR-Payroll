import { describe, expect, it } from "vitest";
import { RATE_ROWS } from "../../src/pension/rate-table";
import { AR, EN, type WordKey } from "../../src/pension/words";

/** The {name} placeholders in a string, sorted, as one comparable text. */
function placeholders(s: string): string {
  return [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]!).sort().join(",");
}

const keys = Object.keys(EN) as WordKey[];

/** Arabic roots for "approve" and "approved", checked in Arabic text. */
const ARABIC_APPROVAL = ["موافق", "اعتماد", "معتمد", "يعتمد"];

describe("pension words", () => {
  it("has an Arabic key for every English key, and no extra keys", () => {
    expect(keys.filter((k) => !(k in AR))).toEqual([]);
    expect(Object.keys(AR).filter((k) => !(k in EN))).toEqual([]);
  });

  it("gives every key a non-empty English and Arabic string", () => {
    for (const k of keys) {
      expect(EN[k].trim(), k).not.toBe("");
      expect(AR[k].trim(), k).not.toBe("");
    }
  });

  it("uses the same {placeholders} in English and Arabic", () => {
    for (const k of keys) {
      expect(placeholders(AR[k]), k).toBe(placeholders(EN[k]));
    }
  });

  it("never says approve or approval, in English or Arabic", () => {
    for (const k of keys) {
      expect(EN[k], k).not.toMatch(/approv/i);
      expect(AR[k], k).not.toMatch(/approv/i);
      for (const w of ARABIC_APPROVAL) expect(AR[k], k).not.toContain(w);
    }
  });

  it("makes no compliance, certification or acceptance claim", () => {
    for (const k of keys) {
      const s = EN[k].toLowerCase();
      for (const w of ["compliant", "compliance", "certified",
        "certification", "accepted by"]) {
        expect(s, k).not.toContain(w);
      }
    }
  });

  it("uses British spelling in English", () => {
    for (const k of keys) {
      expect(EN[k], k).not.toMatch(/\b\w*iz(e|ed|es|ing|ation)\b/i);
      expect(EN[k], k).not.toMatch(/\b(color|favor|center|honor)\w*/i);
    }
  });

  it("has a rate.row key in both languages for every rate row", () => {
    for (const r of RATE_ROWS) {
      const k = `rate.row.${r.id}` as WordKey;
      expect(EN[k], k).toBeTruthy();
      expect(AR[k], k).toBeTruthy();
    }
  });
});
