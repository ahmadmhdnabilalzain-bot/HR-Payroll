import type { AttendanceDayIn } from "@payroll/engine";
import { beforeAll, describe, expect, it } from "vitest";
import { attendanceDaysOf } from "../../src/attpay/collect";
import {
  ATT_DEFAULT,
  attPayIsOn,
  attPolicyOf,
  reduceAttPay,
} from "../../src/attpay/state";
import { buildDemoData } from "../../src/demo/data/adapter";
import { loadTimeSource } from "../../src/demo/data/time-load";
import { INITIAL, reduce, type DemoState } from "../../src/demo/state";
import { buildPayFx } from "../../src/payfx/engine";
import type { ClockDraft } from "../../src/demo/clock-state";
import { personFor } from "../../src/demo/time-off";
import type { Action } from "../../src/demo/state";
import type { ClockKind } from "@payroll/time-client/clock";

/**
 * Attendance into the pay run (24bl, 24ch; gap 16 early leaving as a
 * company policy). Off by default: nothing moves. On: a short day is
 * an early-leaving deduction capped by the engine's Article 25 rule,
 * extra hours not already paid become overtime pay, and the cut-off
 * day decides which attendance days count.
 */
const d = buildDemoData();
const fx = buildPayFx();
const ID = "emp-003";
const ON = { shortDay: "deduct-minutes" as const, graceMinutes: 0,
  extraHours: "pay" as const };

const day = (date: string, worked: number): AttendanceDayIn => ({ date,
  worked, standard: 480, paidOvertime: 0, excused: false });
const days = (...xs: AttendanceDayIn[]) => new Map([[ID, xs]]);

const TODAY = d.people.asOf;
const run = (s: DemoState, ...a: Action[]): DemoState =>
  a.reduce((x, y) => reduce(x, y), s);
const noon: DemoState = reduce({ ...INITIAL, role: "hr" },
  { type: "clock-now", time: "18:30" });
const jose = personFor(d, "employee");
const draft = (kind: ClockKind, minute: number): ClockDraft => ({
  employeeId: jose, date: TODAY, kind, minute, madeMs: 1000, via: "phone",
  placeId: null, placeName: null, away: false, awayReason: null,
  geoRule: null, geoOutcome: null, geoFlagged: false,
  distanceBand: null, accuracyM: null, photoRef: null, gaps: [],
  gapReason: null });
const dayOf = (minutes: number): Action[] => [
  { type: "clock-consent", employeeId: jose, agreed: true, on: TODAY,
    noticeVersion: 1 },
  { type: "clock-event", draft: draft("in", 480) },
  { type: "clock-event", draft: draft("out", 480 + minutes) }];

beforeAll(async () => {
  await loadTimeSource();
}, 60000);

describe("the policy", () => {
  it("is flag only by default, versioned when saved", () => {
    expect(attPolicyOf(INITIAL)).toEqual(ATT_DEFAULT);
    expect(attPayIsOn(ATT_DEFAULT)).toBe(false);
    const s = reduceAttPay({ attPay: [] }, { type: "attpay-policy",
      by: "x", on: "2026-10-27", shortDay: "deduct-minutes",
      graceMinutes: 999, extraHours: "flag" });
    expect(s.attPay[0]).toMatchObject({ version: 1, graceMinutes: 240 });
    expect(attPayIsOn(attPolicyOf(s))).toBe(true);
  });
});

describe("the demo's own attendance", () => {
  it("default: rows may show, no pay figure moves", () => {
    const r = fx.attendance(attendanceDaysOf(d, INITIAL), ATT_DEFAULT,
      null);
    expect(r.netAfter).toBe(r.netBefore);
    expect(r.rows.every((x) => x.after === x.before)).toBe(true);
  });
  it("on: the seeded extra hours are already paid overtime", () => {
    const r = fx.attendance(attendanceDaysOf(d, INITIAL), ON, null);
    expect(r.netAfter).toBe(r.netBefore);
    expect(r.rows.filter((x) => x.plan.extraMinutes > 0)).toEqual([]);
  });
  it("a day logged short or long in the session counts when on", () => {
    const short = run(noon, ...dayOf(400));
    const days0 = attendanceDaysOf(d, short).get(jose) ?? [];
    expect(days0.filter((x) => x.date === TODAY).map((x) =>
      x.worked)).toEqual([400]);
    const off = fx.attendance(attendanceDaysOf(d, short), ATT_DEFAULT,
      null).rows.find((r) => r.employeeId === jose)!;
    expect(off.netAfter).toBe(off.netBefore);
    const on = fx.attendance(attendanceDaysOf(d, short), ON, null)
      .rows.find((r) => r.employeeId === jose)!;
    expect(on.shortTaken).toBeGreaterThan(0n);
    const long = run(noon, ...dayOf(600));
    const x = fx.attendance(attendanceDaysOf(d, long), ON, null)
      .rows.find((r) => r.employeeId === jose)!;
    expect(x.plan.extraMinutes).toBe(120);
    expect(x.extraPay).toBeGreaterThan(0n);
  });
});

describe("pay figures through the engine", () => {
  it("off: a short day and an extra day change nothing", () => {
    const r = fx.attendance(days(day("2026-10-12", 420),
      day("2026-10-13", 600)), ATT_DEFAULT, null);
    expect(r.rows).toHaveLength(1);
    expect(r.rows[0]!.netAfter).toBe(r.rows[0]!.netBefore);
    expect(r.rows[0]!.shortTaken).toBe(0n);
  });
  it("on: early leaving deducts, extra hours pay", () => {
    const r = fx.attendance(days(day("2026-10-12", 420),
      day("2026-10-13", 600)), ON, null);
    const x = r.rows[0]!;
    expect(x.shortTaken).toBeGreaterThan(0n);
    expect(x.shortTaken).toBe(x.shortAsked);
    expect(x.extraPay).toBeGreaterThan(0n);
    expect(x.netAfter).toBe(x.netBefore - x.shortTaken + x.extraPay);
    expect(x.after.deductions.some((l) => l.traceId ===
      "ded.violation#early-leaving")).toBe(true);
    expect(x.trace.map((l) => l.id)).toContain("att.short");
  });
  it("the cut-off day changes which attendance days count", () => {
    const xs = days(day("2026-10-05", 420), day("2026-10-25", 420));
    const all = fx.attendance(xs, ON, null).rows[0]!;
    const cut = fx.attendance(xs, ON, 20).rows[0]!;
    expect(all.plan.shortMinutes).toBe(120);
    expect(cut.plan.shortMinutes).toBe(60);
    expect(cut.plan.outside).toEqual(["2026-10-25"]);
    expect(cut.shortTaken).toBeLessThan(all.shortTaken);
    expect(fx.attendance(days(day("2026-09-25", 540)), ON, 20)
      .rows[0]!.carriedPay).toBeGreaterThan(0n);
  });
  it("the Article 25 cap holds back a large deduction", () => {
    const many = Array.from({ length: 20 }, (_, i) =>
      day(`2026-10-${String(i + 1).padStart(2, "0")}`, 240));
    const x = fx.attendance(days(...many), ON, null).rows[0]!;
    expect(x.shortTaken).toBeLessThan(x.shortAsked);
    expect(x.shortDeferred).toBe(x.shortAsked - x.shortTaken);
  });
});

describe("the headline stays", () => {
  it("net, gross, file and held are unchanged", () => {
    const h = d.headline();
    expect(h.netTotalFils).toBe(93373094n);
    expect(h.grossTotalFils).toBe(93868094n);
    expect(h.sifTotalFils).toBe(90843094n);
    expect(h.heldNetFils).toBe(2530000n);
  });
});
