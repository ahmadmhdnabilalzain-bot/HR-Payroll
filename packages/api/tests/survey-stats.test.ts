import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { enpsSummary, questionResult } from "../src/talent/survey-stats";
import { suppressGroups } from "../src/talent/suppression";

const many = (v: number, n: number) => Array.from({ length: n }, () => v);

describe("survey statistics (pure)", () => {
  it("enps_examples", () => {
    expect(enpsSummary([...many(10, 5), ...many(8, 3), ...many(3, 2)]))
      .toEqual({ promoters: 5, passives: 3, detractors: 2, score: 30 });
    expect(enpsSummary([9, ...many(7, 5), 0, 6])!.score).toBe(-13);
    expect(enpsSummary([9, 10, ...many(7, 5), 2])!.score).toBe(13);
    expect(enpsSummary([])).toBeNull();
  });

  it("scale_mean_and_counts", () => {
    const r = questionResult({ id: "q1", text: "Mood", kind: "scale-5" },
      [3, 4, 4]);
    expect(r.counts.map((c) => c.count)).toEqual([0, 0, 1, 2, 0]);
    expect(r.mean).toBe("3.7");
    expect(r.enps).toBeNull();
    const yn = questionResult({ id: "q2", text: "Ok?", kind: "yes-no" },
      [1, 1, 0]);
    expect(yn.counts).toEqual([{ value: 0, count: 1 },
      { value: 1, count: 2 }]);
  });

  it("suppression_blocks_subtraction", () => {
    const g = (key: string, count: number) => ({ key, name: key, count });
    expect(suppressGroups([g("A", 10), g("B", 8), g("C", 2)], 5))
      .toEqual({ shown: ["A"], other: ["B", "C"], hidden: [] });
    expect(suppressGroups([g("A", 3), g("B", 3)], 5))
      .toEqual({ shown: [], other: ["A", "B"], hidden: [] });
    expect(suppressGroups([g("A", 2)], 5))
      .toEqual({ shown: [], other: null, hidden: ["A"] });
    expect(suppressGroups([g("A", 6), g("B", 0)], 5))
      .toEqual({ shown: ["A"], other: null, hidden: [] });
  });

  it("suppression_property", () => {
    fc.assert(fc.property(fc.array(fc.integer({ min: 0, max: 30 }),
      { minLength: 1, maxLength: 12 }), fc.integer({ min: 3, max: 10 }),
    (counts, min) => {
      const groups = counts.map((count, i) => ({ key: `k${i}`,
        name: `G${i % 4}`, count }));
      const r = suppressGroups(groups, min);
      const n = (k: string) => groups.find((x) => x.key === k)!.count;
      const total = counts.reduce((a, b) => a + b, 0);
      for (const k of r.shown) expect(n(k)).toBeGreaterThanOrEqual(min);
      const other = (r.other ?? []).reduce((a, k) => a + n(k), 0);
      if (r.other !== null) expect(other).toBeGreaterThanOrEqual(min);
      const shown = r.shown.reduce((a, k) => a + n(k), 0) + other;
      if (total >= min) expect(shown).toBe(total);
      else expect(shown).toBe(0);
    }));
  });
});
