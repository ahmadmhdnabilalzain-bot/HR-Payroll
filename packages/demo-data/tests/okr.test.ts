import { describe, expect, it } from "vitest";
import {
  buildDemoCompany,
  emiratiShare,
  goalViews,
  headlineTotals,
  kpiLibrary,
  okrLive,
  okrSeed,
} from "../src/index";

const c = buildDemoCompany();
const seed = okrSeed(c);
const ids = (xs: { id: string }[]) => xs.map((x) => x.id);

describe("the OKR seed", () => {
  it("has unique ids and every reference resolves", () => {
    for (const list of [seed.cycles, seed.objectives, seed.keyResults,
      seed.checkIns, seed.initiatives]) {
      expect(new Set(ids(list)).size).toBe(list.length);
    }
    const obs = new Set(ids(seed.objectives));
    const cycles = new Set(ids(seed.cycles));
    const krs = new Set(ids(seed.keyResults));
    const people = new Set(c.employees.map((e) => e.id));
    for (const o of seed.objectives) {
      expect(cycles.has(o.cycleId), o.id).toBe(true);
      expect(o.parentId === null || obs.has(o.parentId), o.id).toBe(true);
      expect(people.has(o.ownerId), o.id).toBe(true);
      for (const p of o.contributors) expect(people.has(p)).toBe(true);
    }
    for (const k of seed.keyResults) {
      expect(obs.has(k.objectiveId), k.id).toBe(true);
      expect(people.has(k.ownerId), k.id).toBe(true);
    }
    for (const x of seed.checkIns) expect(krs.has(x.krId)).toBe(true);
    for (const x of seed.initiatives) expect(krs.has(x.krId)).toBe(true);
  });

  it("has no parent cycle and only company objectives at the top", () => {
    const by = new Map(seed.objectives.map((o) => [o.id, o]));
    for (const o of seed.objectives) {
      let at = o;
      for (let i = 0; i < 10 && at.parentId !== null; i++) {
        at = by.get(at.parentId)!;
      }
      expect([o.id, at.parentId]).toEqual([o.id, null]);
      expect([o.id, at.level]).toEqual([o.id, "company"]);
      if (o.level === "company") expect(o.parentId).toBeNull();
      else expect(o.parentId, o.id).not.toBeNull();
    }
  });

  it("links key results to goals and reads the staff list live", () => {
    const goals = goalViews(c);
    const linked = seed.keyResults.filter((k) => k.source?.kind === "goal");
    expect(linked.length).toBeGreaterThan(20);
    for (const k of linked) {
      const g = goals.find((x) => x.id === (k.source as
        { goalId: string }).goalId)!;
      expect([k.id, k.current, k.target]).toEqual([k.id, g.current,
        g.target]);
      expect(k.start).toBe(0);
      expect(okrLive(c, k.source!)).toBe(g.current);
    }
    const share = seed.keyResults.find((k) => k.source?.kind === "staff")!;
    expect(share.current).toBe(emiratiShare(c));
    expect(emiratiShare(c)).toBeGreaterThan(30);
  });

  it("names each linked key result as its goal is named", () => {
    const lib = new Set(kpiLibrary(c).map((k) => k.title));
    const own = new Set(goalViews(c).map((g) => g.title));
    for (const k of seed.keyResults) {
      if (k.source?.kind !== "goal") continue;
      expect(own.has(k.title) || lib.has(k.title), k.title).toBe(true);
    }
  });

  it("keeps non-money values short of a four digit figure", () => {
    for (const k of seed.keyResults.filter((x) => x.unit !== "money")) {
      for (const v of [k.start, k.target, k.current]) {
        expect([k.id, Math.abs(v) < 1000]).toEqual([k.id, true]);
      }
    }
  });

  it("is deterministic, and payroll headline numbers are untouched", () => {
    expect(okrSeed(c)).toEqual(seed);
    const h = headlineTotals(c);
    expect([h.sifTotal, h.heldNet, h.net])
      .toEqual([90843094n, 2530000n, 93373094n]);
  });

  it("has a closed quarter with a saved review and an open next one", () => {
    expect(seed.cycles.find((x) => x.id === "q3-2026")!.state)
      .toBe("closed");
    expect(seed.reviews.map((r) => r.cycleId)).toEqual(["q3-2026"]);
    expect(seed.cycles.find((x) => x.id === "q4-2026")!.state)
      .toBe("open");
  });
});
