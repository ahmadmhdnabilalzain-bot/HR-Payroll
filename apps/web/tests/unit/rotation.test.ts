import { describe, expect, it } from "vitest";
import { buildDemoData } from "../../src/demo/data/adapter";
import { applyOps, invertOps } from "../../src/demo/shifts-state";
import { INITIAL, type DemoState } from "../../src/demo/state";
import { createT } from "../../src/i18n/t";
import {
  cycleDayOf,
  cycleProblem,
  generateRotation,
  restBetween,
  staggered,
  toWrite,
  type RotationInput,
} from "../../src/shifts/rotation";
import { buildView } from "../../src/shifts/model";
import { doer, Ids } from "../../src/shifts/ops";
import { applyRotationOps, saveTplOps } from "../../src/shifts/rotation-ops";
import { planRotation, type PlanInput } from "../../src/shifts/rotation-plan";
import { BUILTIN_TPLS, templatesOf } from "../../src/shifts/rotation-templates";

const D = "S-DAY";
const N = "S-NIGHT";
const days = (from: string, n: number): string[] => Array.from({ length:
  n }, (_, i) => `2026-11-${String(Number(from.slice(8)) + i)
  .padStart(2, "0")}`);

const hours = { [D]: { start: 480, end: 1020 }, [N]: { start: 1320,
  end: 1800 }, "S-EARLY": { start: 420, end: 960 } };

const base = (over: Partial<RotationInput> = {}): RotationInput => ({
  cycle: { days: [D, D, D, D, null, null] }, dates: days("2026-11-09", 14),
  members: [{ id: "a", offset: 0 }], hours, blocked: () => null,
  isWorkDay: () => true, maxConsecutive: 6, minRestMinutes: 720, ...over });

const shiftsOf = (g: ReturnType<typeof generateRotation>, id: string):
  (string | null)[] => g.entries.filter((e) => e.employeeId === id)
  .map((e) => e.shiftId);

describe("the cycle", () => {
  it("wraps-on-calendar-days-from-the-start", () => {
    const g = generateRotation(base());
    expect(shiftsOf(g, "a")).toEqual([D, D, D, D, null, null, D, D, D, D,
      null, null, D, D]);
    expect(g.entries.map((e) => e.cycleDay)).toEqual([0, 1, 2, 3, 4, 5, 0,
      1, 2, 3, 4, 5, 0, 1]);
  });

  it("an-offset-starts-a-person-further-into-the-cycle", () => {
    const g = generateRotation(base({ members: [{ id: "a", offset: 4 }] }));
    expect(shiftsOf(g, "a").slice(0, 4)).toEqual([null, null, D, D]);
  });

  it("negative-and-long-offsets-wrap-the-same-way", () => {
    expect(cycleDayOf(0, -1, 6)).toBe(5);
    expect(cycleDayOf(0, -13, 6)).toBe(5);
    expect(cycleDayOf(0, 13, 6)).toBe(1);
    expect(cycleDayOf(5, 1, 6)).toBe(0);
  });

  it("staggered-gives-each-person-a-step-further-on", () => {
    expect(staggered(["a", "b", "c"], 2, 1)).toEqual([{ id: "a", offset: 1 },
      { id: "b", offset: 3 }, { id: "c", offset: 5 }]);
    const g = generateRotation(base({ members: staggered(["a", "b"], 2) }));
    expect(shiftsOf(g, "b").slice(0, 4)).toEqual([D, D, null, null]);
  });

  it("a-one-day-cycle-or-an-empty-run-makes-nothing", () => {
    expect(generateRotation(base({ dates: [] })).entries).toEqual([]);
    expect(generateRotation(base({ cycle: { days: [] } })).entries)
      .toEqual([]);
  });
});

describe("leave, holidays and days people cannot work", () => {
  it("a-blocked-day-is-skipped-and-the-cycle-does-not-move", () => {
    const g = generateRotation(base({ blocked: (_id, date) =>
      date === "2026-11-10" ? "leave" : null }));
    const e = g.entries.find((x) => x.date === "2026-11-10")!;
    expect(e.skipped).toBe("leave");
    expect(e.cycleDay).toBe(1);
    expect(g.entries.find((x) => x.date === "2026-11-11")!.cycleDay)
      .toBe(2);
    expect(toWrite(g.entries, () => null).some((x) => x.date ===
      "2026-11-10")).toBe(false);
  });

  it("leave-breaks-a-run-of-days-in-a-row", () => {
    const six = { cycle: { days: [D, D, D, D, D, D, D, null] },
      dates: days("2026-11-09", 8), maxConsecutive: 6 };
    expect(generateRotation(base(six)).issues.map((i) => i.code))
      .toEqual(["consecutive"]);
    const g = generateRotation(base({ ...six, blocked: (_i, d) =>
      d === "2026-11-12" ? "leave" : null }));
    expect(g.issues.filter((i) => i.code === "consecutive")).toEqual([]);
  });

  it("every-skip-reason-is-kept", () => {
    const g = generateRotation(base({ blocked: (_i, d) => d ===
      "2026-11-09" ? "holiday" : d === "2026-11-10" ? "away" : null }));
    expect(g.entries.slice(0, 2).map((e) => e.skipped)).toEqual(["holiday",
      "away"]);
  });
});

describe("rest and rest-day rules", () => {
  it("too-many-days-in-a-row-is-said-with-the-run", () => {
    const g = generateRotation(base({ cycle: { days: [D, D, D, D, D, D, D,
      null] }, dates: days("2026-11-09", 8), maxConsecutive: 5 }));
    const i = g.issues.find((x) => x.code === "consecutive")!;
    expect(i.amount).toBe(7);
    expect(i.dates).toHaveLength(7);
  });

  it("the-limit-itself-is-fine", () => {
    const g = generateRotation(base({ cycle: { days: [D, D, D, D, D, D,
      null] }, dates: days("2026-11-09", 7), maxConsecutive: 6 }));
    expect(g.issues).toEqual([]);
  });

  it("a-night-then-a-day-leaves-too-little-rest", () => {
    expect(restBetween(hours[N], hours[D])).toBe(120);
    expect(restBetween(hours[D], hours["S-EARLY"])).toBe(420 + 420);
    const g = generateRotation(base({ cycle: { days: [N, D, null] },
      dates: days("2026-11-09", 3) }));
    const i = g.issues.find((x) => x.code === "rest")!;
    expect(i.amount).toBe(120);
    expect(i.dates).toEqual(["2026-11-09", "2026-11-10"]);
  });

  it("night-after-night-has-enough-rest-for-the-company-setting", () => {
    const g = generateRotation(base({ cycle: { days: [N, N, null] },
      dates: days("2026-11-09", 3) }));
    expect(g.issues).toEqual([]);
  });

  it("a-stricter-setting-says-more", () => {
    const g = generateRotation(base({ cycle: { days: [D, "S-EARLY", null] },
      dates: days("2026-11-09", 3), minRestMinutes: 900 }));
    expect(g.issues.map((i) => i.code)).toEqual(["rest"]);
  });

  it("a-shift-on-a-rest-day-is-flagged", () => {
    const g = generateRotation(base({ isWorkDay: (d) => d !== "2026-11-14",
      cycle: { days: [D, D, D, D, D, D, null] },
      dates: days("2026-11-09", 7) }));
    expect(g.issues.filter((i) => i.code === "rest-day")
      .map((i) => i.dates[0])).toEqual(["2026-11-14"]);
  });
});

describe("what a cycle needs", () => {
  const known = [D, N];
  it("rejects-the-bad-ones", () => {
    expect(cycleProblem([D], known)).toBe("short");
    expect(cycleProblem(Array.from({ length: 29 }, () => null), known))
      .toBe("long");
    expect(cycleProblem([null, null], known)).toBe("no-shift");
    expect(cycleProblem([D, D], known)).toBe("no-off");
    expect(cycleProblem([D, "S-X", null], known)).toBe("unknown");
    expect(cycleProblem([D, null], known)).toBeNull();
  });

  it("the-sample-templates-are-all-fine", () => {
    const d = buildDemoData();
    for (const x of BUILTIN_TPLS) {
      expect(cycleProblem(x.days, d.shifts.shifts.map((s) => s.id)))
        .toBeNull();
    }
  });

  it("writes-only-the-days-that-differ", () => {
    const g = generateRotation(base());
    const w = toWrite(g.entries, (_i, d) => d === "2026-11-09" ? D : null);
    expect(w.some((e) => e.date === "2026-11-09")).toBe(false);
    expect(w.some((e) => e.date === "2026-11-10")).toBe(true);
    expect(w.every((e) => e.shiftId !== null)).toBe(true);
  });
});

describe("a rotation against the roster", () => {
  const d = buildDemoData();
  const v = buildView(d, INITIAL.shifts);
  const t = createT("en");
  const hr = doer(d, "hr", d.people.personas().hrId);
  const input: PlanInput = { cycle: BUILTIN_TPLS[0]!.days, branchId: "hq",
    role: "all", from: "2026-11-09", weeks: 2, stagger: 1, base: 0,
    maxConsecutive: 6 };
  const run = (s: DemoState, ops: Parameters<typeof applyOps>[1]):
    DemoState => ({ ...s, shifts: applyOps(s.shifts, ops) });

  it("a-published-week-is-left-alone", () => {
    const p = planRotation(d, v, { ...input, from: "2026-11-02" });
    expect(p.publishedWeeks).toEqual(["2026-11-02"]);
    expect(p.dates[0]).toBe("2026-11-09");
    expect(p.dates).toHaveLength(7);
  });

  it("the-team-is-the-branch-or-one-role", () => {
    const all = planRotation(d, v, input).people.length;
    const one = planRotation(d, v, { ...input, role: "payments" }).people;
    expect(one.map((x) => x.id)).toEqual(["emp-017", "emp-018"]);
    expect(all).toBeGreaterThan(one.length);
  });

  it("leave-a-holiday-and-an-own-no-are-skipped-and-counted", () => {
    const p = planRotation(d, v, { ...input, from: "2026-11-09",
      weeks: 2 });
    expect(p.skips.away).toBeGreaterThan(0);
    const q = planRotation(d, v, { ...input, from: "2026-11-16",
      weeks: 1, role: "payments" });
    expect(q.skips.leave).toBe(5);
    const h = planRotation(d, v, { ...input, from: "2026-11-30", weeks: 1,
      role: "payments" });
    expect(h.skips.holiday).toBe(4);
  });

  it("a-region-with-no-room-in-the-roster-writes-nothing", () => {
    const p = planRotation(d, v, { ...input, from: "2027-03-01" });
    expect(p.dates).toEqual([]);
    expect(p.writes).toEqual([]);
  });

  it("applying-puts-the-roster-as-a-draft-and-again-writes-nothing", () => {
    const p = planRotation(d, v, input);
    expect(p.writes.length).toBeGreaterThan(0);
    const ids = new Ids(INITIAL.shifts.nextN);
    const ops = applyRotationOps(d, v, ids, hr, p, { id: "rot-4-2",
      name: "4 on, 2 off" }, "hq", input.from, input.weeks);
    const s1 = run(INITIAL, ops);
    const v1 = buildView(d, s1.shifts);
    for (const e of p.writes) {
      const c = v1.rows.find((r) => r.employeeId === e.employeeId)!.cells
        .find((x) => x.date === e.date)!;
      expect(c.shiftId).toBe(e.shiftId);
    }
    expect(s1.shifts.rotRuns).toHaveLength(1);
    expect(s1.shifts.published).toEqual(INITIAL.shifts.published);
    expect(s1.shifts.log.every((c) => !c.afterPublish)).toBe(true);
    expect(planRotation(d, v1, input).writes).toEqual([]);
    const back = run(s1, invertOps(INITIAL.shifts, ops)).shifts;
    expect(back.rotRuns).toEqual([]);
    expect({ ...back, rotRuns: undefined }).toEqual({ ...INITIAL.shifts,
      rotRuns: undefined });
  });

  it("the-preview-reports-coverage-checks-and-extra-pay", () => {
    const p = planRotation(d, v, { ...input, role: "payments" });
    expect(typeof p.gapHoursBefore).toBe("number");
    expect(typeof p.gapHoursAfter).toBe("number");
    expect(p.extras).toHaveLength(2);
    const six = planRotation(d, v, { ...input, role: "payments",
      cycle: BUILTIN_TPLS[1]!.days, weeks: 3 });
    expect(six.gen.issues.some((i) => i.code === "rest-day")).toBe(true);
  });

  it("the-roster-is-unchanged-until-a-rotation-is-applied", () => {
    planRotation(d, v, input);
    expect(buildView(d, INITIAL.shifts).rows).toEqual(v.rows);
  });
});

describe("templates", () => {
  const d = buildDemoData();
  const t = createT("en");

  it("the-sample-ones-come-first-then-the-demos-own", () => {
    const ids = new Ids(INITIAL.shifts.nextN);
    const made = saveTplOps(ids, doer(d, "hr", "emp-028"), "Mine", "n",
      [D, null], "rot-4-2");
    const s = applyOps(INITIAL.shifts, made.ops);
    const all = templatesOf(s, t);
    expect(all.map((x) => x.id)).toEqual([...BUILTIN_TPLS.map((x) =>
      x.id), made.tpl.id]);
    expect(all.at(-1)!.builtin).toBe(false);
    expect(all[0]!.name).toBe("4 on, 2 off");
    const gone = applyOps(s, [{ k: "pull", f: "tpls", id: made.tpl.id }]);
    expect(templatesOf(gone, t)).toHaveLength(BUILTIN_TPLS.length);
  });

  it("the-start-state-has-none-of-the-new-fields", () => {
    expect(JSON.stringify(INITIAL.shifts)).not.toContain("tpls");
    expect(JSON.stringify(INITIAL.shifts)).not.toContain("changeReqs");
  });
});
