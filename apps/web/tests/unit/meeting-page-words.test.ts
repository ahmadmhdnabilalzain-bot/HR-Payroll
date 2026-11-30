import { describe, expect, it } from "vitest";
import { AR, EN } from "../../src/meetings/words/page";

const holes = (s: string): string[] => [...s.matchAll(/\{(\w+)\}/g)]
  .map((m) => m[1] ?? "").sort();

describe("meeting page words", () => {
  it("has the same keys in English and Arabic", () => {
    expect(Object.keys(AR).sort()).toEqual(Object.keys(EN).sort());
  });
  it("has the same placeholders", () => {
    for (const [k, v] of Object.entries(EN)) {
      expect(holes(AR[k] ?? ""), k).toEqual(holes(v));
    }
  });
  it("never says approved and keeps the key prefixes", () => {
    for (const [k, v] of Object.entries({ ...EN, ...AR })) {
      expect(/approv/i.test(v), k).toBe(false);
      expect(/^(page|reply|minutes|ptask)\./.test(k)).toBe(true);
    }
  });
});
