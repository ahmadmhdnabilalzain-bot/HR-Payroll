import { describe, expect, it } from "vitest";
import {
  check, PAIRS, readTokensCss, THEMES,
} from "../../scripts/contrast";

describe("contrast (WCAG 2.2 AA, all four themes)", () => {
  const results = check(readTokensCss());

  it("checks every pair in every theme", () => {
    expect(results).toHaveLength(PAIRS.length * THEMES.length);
  });

  for (const theme of THEMES) {
    it(`${theme}: every text pair is 4.5 and every UI pair 3`, () => {
      const bad = results.filter((r) => r.theme === theme && !r.ok)
        .map((r) => `${r.role}: ${r.fg} on ${r.bg} ${r.ratio.toFixed(2)}`);
      expect(bad).toEqual([]);
    });
  }
});
