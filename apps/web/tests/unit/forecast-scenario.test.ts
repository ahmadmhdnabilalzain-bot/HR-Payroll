import { describe, expect, it } from "vitest";
import { buildDemoData } from "../../src/demo/data/adapter";
import { PROJECTS, SEED_ENTRIES } from "../../src/billing/seed";
import type { BillEntry, BillProject } from "../../src/billing/types";
import {
  AVERAGE_OF_MONTHS,
  BEST_LIFT_POINTS,
  billingPart,
  buildForecast,
  chanceFor,
  hoursPercent,
  lastActualMonth,
  MONTHS_SHOWN,
  monthsFrom,
  pipeline,
  SCENARIOS,
  scenarioStages,
  WORST_CUT_OFF,
  type ForecastIn,
  type Opp,
  type Stage,
} from "../../src/forecast/scenario";

const STAGES: Stage[] = [
  { id: "new", probability: 10, kind: "open" },
  { id: "mid", probability: 40, kind: "open" },
  { id: "late", probability: 50, kind: "open" },
  { id: "near", probability: 90, kind: "open" },
  { id: "won", probability: 100, kind: "won" },
  { id: "lost", probability: 0, kind: "lost" },
];

const opp = (id: string, stage: string, value: number, closeBy: string):
  Opp => ({ id, name: id, stage, value, closeBy });

const MONTHS = monthsFrom("2026-10-27");

const project = (over: Partial<BillProject> = {}): BillProject => ({
  id: "p", clientId: "c", name: { en: "P", ar: "م" }, status: "active",
  budgetMinutes: 6000, rounding: "half-up",
  rates: { roles: { analyst: 22000 }, people: { b: 24050 } }, ...over });

const e = (id: string, who: string, date: string, minutes: number,
  billable = true, projectId = "p"): BillEntry => ({ id,
  employeeId: who, projectId, date, minutes, billable });

const JOBS: Record<string, string> = { a: "analyst", b: "analyst",
  c: "none" };
const person = (id: string) => ({ id, jobKey: JOBS[id] ?? "" });

const HOURS: BillEntry[] = [
  e("1", "a", "2026-09-10", 600), e("2", "a", "2026-10-10", 300),
  e("3", "b", "2026-10-11", 450), e("4", "c", "2026-10-12", 120),
  e("5", "a", "2026-10-13", 60, false)];

describe("months", () => {
  it("starts at the demo month and runs twelve months", () => {
    expect(MONTHS).toHaveLength(12);
    expect(MONTHS[0]).toBe("2026-10");
    expect(MONTHS[11]).toBe("2027-09");
    expect(MONTHS_SHOWN).toBe(12);
  });
  it("rolls from the demo's date, not the real clock", () => {
    expect(monthsFrom("2027-01-15")[0]).toBe("2027-01");
    expect(monthsFrom("2027-01-15")).toHaveLength(MONTHS_SHOWN);
  });
});

describe("chance by view", () => {
  it("expected keeps the stage chance", () => {
    expect(chanceFor(40, "expected")).toBe(40);
  });
  it("best adds the lift and caps at 100", () => {
    expect(chanceFor(40, "best")).toBe(40 + BEST_LIFT_POINTS);
    expect(chanceFor(95, "best")).toBe(100);
  });
  it("worst zeroes stages below the cut-off, keeps the rest", () => {
    expect(chanceFor(WORST_CUT_OFF - 1, "worst")).toBe(0);
    expect(chanceFor(WORST_CUT_OFF, "worst")).toBe(WORST_CUT_OFF);
    expect(chanceFor(90, "worst")).toBe(90);
  });
  it("leaves won and lost stages as they are", () => {
    const st = scenarioStages(STAGES, "best");
    expect(st.find((x) => x.id === "won")?.probability).toBe(100);
    expect(st.find((x) => x.id === "lost")?.probability).toBe(0);
  });
});

describe("pipeline", () => {
  const opps = [opp("o1", "mid", 100_000, "2026-11-20"),
    opp("o2", "near", 50_001, "2026-11-02"),
    opp("o3", "won", 900_000, "2026-11-05"),
    opp("o4", "lost", 800_000, "2026-11-06"),
    opp("o5", "new", 70_000, "2026-08-15"),
    opp("o6", "mid", 10_000, "2027-11-01"),
    opp("o7", "ghost", 10_000, "2026-11-09")];

  it("never counts a won, a lost or an unknown-stage opportunity", () => {
    for (const v of SCENARIOS) {
      const ids = pipeline(opps, STAGES, v, MONTHS).lines.map((l) => l.id);
      expect(ids).not.toContain("o3");
      expect(ids).not.toContain("o4");
      expect(ids).not.toContain("o7");
    }
  });
  it("weights value by chance, in the month of closeBy", () => {
    const p = pipeline(opps, STAGES, "expected", MONTHS);
    const l1 = p.lines.find((l) => l.id === "o1");
    expect(l1).toMatchObject({ month: "2026-11", chance: 40,
      weighted: 40_000, overdue: false });
    // 50,001 at 90 percent, half up
    expect(p.lines.find((l) => l.id === "o2")?.weighted).toBe(45_001);
  });
  it("counts an overdue one in the first month, labelled", () => {
    const l = pipeline(opps, STAGES, "expected", MONTHS).lines
      .find((x) => x.id === "o5");
    expect(l).toMatchObject({ month: "2026-10", overdue: true,
      weighted: 7_000 });
  });
  it("leaves out, and counts, opportunities after the last month", () => {
    const p = pipeline(opps, STAGES, "expected", MONTHS);
    expect(p.lines.map((l) => l.id)).not.toContain("o6");
    expect(p.beyond).toBe(1);
  });
  it("counts a close in the twelfth month, not beyond", () => {
    const p = pipeline([opp("o8", "mid", 20_000, "2027-09-20")], STAGES,
      "expected", MONTHS);
    expect(p.lines).toMatchObject([{ id: "o8", month: "2027-09" }]);
    expect(p.beyond).toBe(0);
  });
  it("best >= expected >= worst for every opportunity", () => {
    const by = (v: "best" | "expected" | "worst") =>
      new Map(pipeline(opps, STAGES, v, MONTHS).lines
        .map((l) => [l.id, l.weighted]));
    const b = by("best");
    const x = by("expected");
    const w = by("worst");
    for (const [id, n] of x) {
      expect(b.get(id) ?? 0).toBeGreaterThanOrEqual(n);
      expect(n).toBeGreaterThanOrEqual(w.get(id) ?? 0);
    }
    expect(w.get("o1")).toBe(0);
    expect(w.get("o2")).toBe(45_001);
  });
});

describe("billing part", () => {
  const last = lastActualMonth(HOURS);
  it("finds the last month with logged hours", () => {
    expect(last).toBe("2026-10");
    expect(lastActualMonth([])).toBeNull();
  });
  it("prices logged hours with the person rate over the role rate", () => {
    const part = billingPart([project()], HOURS, person, "2026-10", last,
      "expected");
    const a = part.lines.find((l) => l.employeeId === "a");
    const b = part.lines.find((l) => l.employeeId === "b");
    expect(a).toMatchObject({ minutes: 300, rateFrom: "role",
      amountFils: 110_000, basis: "logged" });
    expect(b).toMatchObject({ rateFrom: "person",
      amountFils: Math.round(450 * 24050 / 60) });
    expect(part.unpricedMinutes).toBe(120);
  });
  it("logged months are the same in every view", () => {
    const f = (v: "best" | "expected" | "worst") => billingPart(
      [project()], HOURS, person, "2026-10", last, v).lines
      .map((l) => l.amountFils);
    expect(f("best")).toEqual(f("worst"));
  });
  it("forecasts from the average of the last two months", () => {
    // a: 600 and 300 minutes, average 450 minutes at 220.00 an hour
    const part = billingPart([project()], HOURS, person, "2026-11", last,
      "expected");
    const a = part.lines.find((l) => l.employeeId === "a");
    expect(AVERAGE_OF_MONTHS).toBe(2);
    expect(a).toMatchObject({ basis: "average", from: [300, 600],
      minutes: 450, amountFils: 165_000 });
  });
  it("best is plus 10 percent, worst minus 20 percent", () => {
    expect(hoursPercent("best")).toBe(110);
    expect(hoursPercent("worst")).toBe(80);
    const at = (v: "best" | "expected" | "worst") => billingPart(
      [project()], HOURS, person, "2026-12", last, v).lines
      .find((l) => l.employeeId === "a")?.amountFils;
    expect(at("best")).toBe(181_500);
    expect(at("worst")).toBe(132_000);
  });
  it("forecasts only for active projects", () => {
    for (const status of ["on-hold", "closed"] as const) {
      const part = billingPart([project({ status })], HOURS, person,
        "2026-11", last, "expected");
      expect(part.lines).toEqual([]);
    }
  });
  it("rounds by the project's own mode", () => {
    const hrs = [e("1", "a", "2026-09-10", 1), e("2", "a", "2026-10-10", 1)];
    const at = (rounding: BillProject["rounding"]) => billingPart(
      [project({ rounding, rates: { roles: { analyst: 100 },
        people: {} } })], hrs, person, "2026-11", "2026-10", "expected")
      .lines[0]?.amountFils;
    // one minute at 100 fils an hour is 1.666... fils
    expect(at("down")).toBe(1);
    expect(at("up")).toBe(2);
    expect(at("half-up")).toBe(2);
  });
});

describe("the demo forecast", () => {
  const data = buildDemoData();
  const input = (): ForecastIn => ({ asOf: data.payCalendar().asOf,
    // The pipeline comes from the port; none is wired here, so it is
    // empty, as the demo month is (the CRM part is nothing).
    opps: [], stages: STAGES, projects: PROJECTS,
    entries: SEED_ENTRIES,
    person: (id) => ({ id, jobKey: data.grades.roleOf(id)?.jobKey ?? "" }) });

  it("starts at the demo month", () => {
    expect(buildForecast(input(), "expected").months[0]?.month)
      .toBe("2026-10");
  });
  it("best >= expected >= worst in every month, each part too", () => {
    const [b, x, w] = SCENARIOS.map((v) => buildForecast(input(), v));
    for (let i = 0; i < MONTHS.length; i++) {
      const bm = b?.months[i]!;
      const xm = x?.months[i]!;
      const wm = w?.months[i]!;
      expect(bm.total).toBeGreaterThanOrEqual(xm.total);
      expect(xm.total).toBeGreaterThanOrEqual(wm.total);
      expect(bm.pipeAmt).toBeGreaterThanOrEqual(xm.pipeAmt);
      expect(xm.pipeAmt).toBeGreaterThanOrEqual(wm.pipeAmt);
      expect(bm.billing).toBeGreaterThanOrEqual(xm.billing);
      expect(xm.billing).toBeGreaterThanOrEqual(wm.billing);
    }
  });
  it("totals are the two parts, and parts are their lines", () => {
    for (const m of buildForecast(input(), "expected").months) {
      expect(m.total).toBe(m.pipeAmt + m.billing);
      expect(m.pipeAmt).toBe(m.pipe.reduce((n, l) => n + l.weighted, 0));
      expect(m.billing).toBe(m.bill.reduce((n, l) => n + l.amountFils, 0));
    }
  });
  it("counts no won or lost seed opportunity", () => {
    const local = [opp("w1", "won", 900_000, "2026-11-05"),
      opp("l1", "lost", 800_000, "2026-11-06"),
      opp("n1", "mid", 100_000, "2026-11-20")];
    const f2 = buildForecast({ ...input(), opps: local }, "best");
    const ids2 = f2.months.flatMap((m) => m.pipe.map((l) => l.id));
    expect(ids2).toContain("n1");
    expect(ids2).not.toContain("w1");
    expect(ids2).not.toContain("l1");
  });
  it("expected total of the demo month, in fils", () => {
    const m = buildForecast(input(), "expected").months[0]!;
    expect(m.pipeAmt).toBe(0);
    expect(m.total).toBe(m.billing);
    expect(m.billing).toBeGreaterThan(0);
    expect(m.total).toBe(9_894_633);
  });
});
