import { describe, expect, it } from "vitest";
import {
  expectedProgress,
  isBehind,
  krProgress,
  pctOf,
  rollup,
  weightedMean,
} from "../../src/okr/math";
import {
  checkInDue,
  objectiveAtRisk,
  reasonText,
  riskReasons,
  statusOf,
  type RiskInput,
} from "../../src/okr/risk";

describe("progress of a key result", () => {
  it("is the share of the way from start to target", () => {
    expect(krProgress(0, 100, 62)).toBe(0.62);
    expect(krProgress(41, 55, 48)).toBe(0.5);
  });
  it("works for a metric that should go down", () => {
    expect(krProgress(12, 6, 9)).toBe(0.5);
    expect(krProgress(14, 0, 3)).toBeCloseTo(11 / 14);
  });
  it("stays between 0 and 100 percent", () => {
    expect(krProgress(0, 10, 15)).toBe(1);
    expect(krProgress(10, 0, 15)).toBe(0);
    expect(krProgress(5, 10, 2)).toBe(0);
  });
  it("handles a target equal to the start", () => {
    expect(krProgress(5, 5, 5)).toBe(1);
    expect(krProgress(5, 5, 4)).toBe(0);
  });
  it("floors percentages like the Goals page", () => {
    expect(pctOf(0.7999999999)).toBe(79);
    expect(pctOf(0.72)).toBe(72);
    expect(pctOf(71 / 99)).toBe(71);
  });
});

describe("weights", () => {
  it("weighs by relative weight, not by a total of 100", () => {
    expect(weightedMean([{ value: 1, weight: 30 }, { value: 0,
      weight: 10 }])).toBe(0.75);
    expect(weightedMean([{ value: 1, weight: 3 }, { value: 0,
      weight: 1 }])).toBe(0.75);
  });
  it("ignores zero and negative weights, and falls back to a mean", () => {
    expect(weightedMean([{ value: 1, weight: 0 }, { value: 0,
      weight: 2 }])).toBe(0);
    expect(weightedMean([{ value: 1, weight: -4 }, { value: 0.5,
      weight: 2 }])).toBe(0.5);
    expect(weightedMean([{ value: 1, weight: 0 }, { value: 0,
      weight: 0 }])).toBe(0.5);
    expect(weightedMean([])).toBe(0);
  });
});

describe("the expected line", () => {
  const year = { start: "2026-01-01", end: "2026-12-31" };
  it("runs straight from the start to the end of a cycle", () => {
    expect(expectedProgress(year, "2026-01-01")).toBe(0);
    expect(expectedProgress(year, "2026-12-31")).toBe(1);
    expect(expectedProgress({ start: "2026-10-01", end: "2026-10-11" },
      "2026-10-06")).toBe(0.5);
  });
  it("is the Goals pace on 27 October", () => {
    expect(pctOf(expectedProgress(year, "2026-10-27"))).toBe(82);
  });
  it("is clamped before the start and after the end", () => {
    expect(expectedProgress(year, "2025-06-01")).toBe(0);
    expect(expectedProgress(year, "2027-06-01")).toBe(1);
  });
  it("is behind only more than ten points under the line", () => {
    expect(isBehind(0.72, 0.82)).toBe(false);
    expect(isBehind(0.71, 0.82)).toBe(true);
    expect(isBehind(0.5, 0.5)).toBe(false);
  });
});

describe("the alignment roll-up", () => {
  const kids: Record<string, string[]> = { co: ["a", "b"], a: ["a1", "a2"],
    b: [], a1: [], a2: [] };
  const weight: Record<string, number> = { a: 3, b: 1, a1: 1, a2: 1 };
  const own: Record<string, number> = { co: 0.1, a: 0.2, b: 1, a1: 1,
    a2: 0 };
  const run = (id: string) => rollup(id, (x) => kids[x] ?? [],
    (x) => weight[x] ?? 1, (x) => own[x] ?? 0);
  it("rolls a leaf up to its own progress", () => {
    expect(run("b")).toBe(1);
    expect(run("a1")).toBe(1);
  });
  it("rolls children up by their weights, level by level", () => {
    expect(run("a")).toBe(0.5);
    // a (0.5) with weight 3 and b (1) with weight 1: 0.625.
    expect(run("co")).toBe(0.625);
  });
  it("does not loop on a cycle in the links", () => {
    const loop = rollup("x", () => ["x"], () => 1, () => 0.4);
    expect(loop).toBe(0.4);
  });
});

describe("the at-risk detector", () => {
  const ok: RiskInput = { progress: 0.5, expected: 0.5, daysSince: 3,
    ownerAway: false, closed: false };
  it("is quiet when on pace and recently checked in", () => {
    expect(riskReasons(ok)).toEqual([]);
    expect(statusOf(ok)).toBe("on-track");
  });
  it("flags behind", () => {
    const r = { ...ok, progress: 0.3 };
    expect(riskReasons(r)).toEqual(["behind"]);
    expect(statusOf(r)).toBe("at-risk");
    expect(reasonText("behind", r)).toContain("30%");
  });
  it("flags no check-in for 14 days, not 13", () => {
    expect(riskReasons({ ...ok, daysSince: 13 })).toEqual([]);
    expect(riskReasons({ ...ok, daysSince: 14 })).toEqual(["stale"]);
    expect(reasonText("stale", { ...ok, daysSince: 21 })).toContain("21");
  });
  it("flags an owner on leave", () => {
    expect(riskReasons({ ...ok, ownerAway: true })).toEqual(["away"]);
  });
  it("lists every reason that applies", () => {
    expect(riskReasons({ ...ok, progress: 0.1, daysSince: 30,
      ownerAway: true })).toEqual(["behind", "stale", "away"]);
  });
  it("never flags a finished key result or a closed cycle", () => {
    const bad = { ...ok, progress: 1, daysSince: 40, ownerAway: true };
    expect(statusOf(bad)).toBe("done");
    expect(riskReasons({ ...bad, progress: 0.2, closed: true })).toEqual([]);
    expect(statusOf({ ...bad, progress: 0.2, closed: true }))
      .toBe("short");
  });
  it("is due a check-in after seven days, while open", () => {
    expect(checkInDue({ ...ok, daysSince: 6 })).toBe(false);
    expect(checkInDue({ ...ok, daysSince: 7 })).toBe(true);
    expect(checkInDue({ ...ok, daysSince: 9, closed: true })).toBe(false);
    expect(checkInDue({ ...ok, daysSince: 9, progress: 1 })).toBe(false);
  });
  it("marks an objective at risk when behind or half its weight is", () => {
    const kr = (status: "on-track" | "at-risk" | "done", weight: number) =>
      ({ status, weight });
    expect(objectiveAtRisk(0.5, 0.5, [kr("on-track", 1)])).toBe(false);
    expect(objectiveAtRisk(0.2, 0.5, [kr("on-track", 1)])).toBe(true);
    expect(objectiveAtRisk(0.5, 0.5, [kr("at-risk", 1),
      kr("on-track", 1)])).toBe(true);
    expect(objectiveAtRisk(0.5, 0.5, [kr("at-risk", 1),
      kr("on-track", 3)])).toBe(false);
    expect(objectiveAtRisk(1, 0.9, [kr("done", 1)])).toBe(false);
  });
});
