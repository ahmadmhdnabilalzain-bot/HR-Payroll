import { describe, expect, it } from "vitest";
import { todayOf } from "../../src/clock/model";
import {
  countsOf,
  directReportIds,
  isInOffice,
  teamOn,
  teamStatuses,
  type TeamStatus,
} from "../../src/clock/team-status";
import type { ClockDraft } from "../../src/demo/clock-state";
import { buildDemoData } from "../../src/demo/data/adapter";
import { buildTimeSource } from "../../src/demo/data/time";
import {
  INITIAL,
  reduce,
  type Action,
  type DemoState,
  type Role,
} from "../../src/demo/state";

/**
 * The one team definition (clock/team-status.ts): each status, the late
 * boundary, leave covering the day, the day's end, and who is on the team.
 * Arjun Menon (emp-016) manages Jose (emp-017), Rafiq (emp-018), Shamma
 * (emp-019) and Nimal (emp-020). Demo day: 27 October 2026.
 */
const d = buildDemoData();
const t = buildTimeSource().data;
const asOf = todayOf(d);
const MANAGER = "emp-016";
const JOSE = "emp-017";
const NIMAL = "emp-020";
const as = (role: Role, more: Partial<DemoState> = {}): DemoState =>
  ({ ...INITIAL, role, ...more });
const run = (s: DemoState, ...xs: Action[]): DemoState =>
  xs.reduce((x, y) => reduce(x, y), s);
const consent = (id: string): Action => ({ type: "clock-consent",
  employeeId: id, agreed: true, on: asOf, noticeVersion: 1 });
const clockIn = (id: string, minute: number): Action => {
  const draft: ClockDraft = { employeeId: id, date: asOf, kind: "in",
    minute, madeMs: 1000, via: "phone", placeId: null, placeName: null,
    away: false, awayReason: null, distanceBand: null, accuracyM: null,
    photoRef: null, gaps: [], gapReason: null, geoOutcome: null,
    geoFlagged: false };
  return { type: "clock-event", draft };
};
/** The demo data with one booked leave added for a person. */
const withLeave = (employeeId: string, startDate: string,
  endDate: string): typeof d => {
  const sample = d.people.leaveRequests()[0]!;
  return { ...d, people: { ...d.people, leaveRequests: () => [
    ...d.people.leaveRequests(), { ...sample, id: `lr-test-${startDate}`,
      employeeId, startDate, endDate, status: "approved",
      approverId: MANAGER, approvalId: null } ] } };
};
const statusOf = (s: DemoState, id: string, date = asOf)
  : TeamStatus | undefined => teamStatuses(d, s, [id], date)[0]?.status;

describe("the team is the manager's direct reports", () => {
  it("never includes the manager, and is the four reports", () => {
    expect(directReportIds(d, MANAGER)).toEqual(["emp-017", "emp-018",
      "emp-019", "emp-020"]);
    expect(directReportIds(d, MANAGER)).not.toContain(MANAGER);
  });

  it("leaves out someone who is not employed on the day", () => {
    // emp-014 left before the demo day, so he is not on the HR roster.
    expect(teamStatuses(d, as("hr"), ["emp-014"])).toEqual([]);
  });
});

describe("the statuses", () => {
  it("In: a clock-in on the register, with its time", () => {
    const row = teamStatuses(d, as("manager"), [JOSE])[0];
    expect(row).toEqual({ id: JOSE, status: "in", clockIn: "08:03",
      lateMinutes: 3 });
  });

  it("In: a clock event made today counts the same way", () => {
    const s = run(as("manager"), consent(NIMAL), clockIn(NIMAL, 480));
    expect(teamStatuses(d, s, [NIMAL])[0]).toEqual({ id: NIMAL,
      status: "in", clockIn: "08:00", lateMinutes: 0 });
  });

  it("Late is more than the grace after the shift start (08:15 in, " +
    "08:16 late)", () => {
    const at = (minute: number) => run(as("manager"), consent(NIMAL),
      clockIn(NIMAL, minute));
    expect(teamStatuses(d, at(495), [NIMAL])[0]).toMatchObject({
      status: "in", clockIn: "08:15", lateMinutes: 15 });
    expect(teamStatuses(d, at(496), [NIMAL])[0]).toMatchObject({
      status: "late", clockIn: "08:16", lateMinutes: 16 });
  });

  it("Late also comes from the register (Jose's day in the seed)", () => {
    // emp-012 is seeded in at 08:34, more than the grace after 08:00.
    expect(teamStatuses(d, as("hr"), ["emp-012"])[0]).toMatchObject({
      status: "late", clockIn: "08:34", lateMinutes: 34 });
    expect(isInOffice("late")).toBe(true);
  });

  it("On leave: booked leave covers today, its first and last day", () => {
    // Nobody is seeded on leave on the demo day, so a booked leave is added
    // to a copy of the data for each case.
    const s = as("hr");
    const ends = withLeave(NIMAL, "2026-10-25", asOf);
    const starts = withLeave(NIMAL, asOf, "2026-10-29");
    expect(teamStatuses(ends, s, [NIMAL])[0]?.status).toBe("on-leave");
    expect(teamStatuses(starts, s, [NIMAL])[0]?.status).toBe("on-leave");
  });

  it("does not count leave that ended the day before", () => {
    const past = withLeave(NIMAL, "2026-10-20", "2026-10-26");
    expect(teamStatuses(past, as("manager", { clockNow: "07:55" }),
      [NIMAL])[0]?.status).toBe("not-recorded");
  });

  it("On leave also covers a seeded unpaid-leave day (booked leave)", () => {
    const day = t.days.find((x) => x.state === "absent-unpaid");
    expect(day).toBeDefined();
    expect(statusOf(as("hr"), day!.employeeId, day!.date))
      .toBe("on-leave");
  });

  it("Absent: the register marks the day absent-unpaid, with no leave", () => {
    const marked = { ...d, clock: { ...d.clock, attendance: () => ({
      state: "absent-unpaid" as const, clockIn: null }) } };
    expect(teamStatuses(marked, as("manager", { clockNow: "07:55" }),
      [NIMAL])[0]?.status).toBe("absent");
  });

  it("Not recorded: no clock-in yet and the day is not over", () => {
    expect(statusOf(as("manager", { clockNow: "07:55" }), NIMAL))
      .toBe("not-recorded");
    expect(statusOf(as("manager", { clockNow: "16:59" }), NIMAL))
      .toBe("not-recorded");
  });

  it("Absent: no clock-in and the day has ended at the shift end", () => {
    // The shift ends at 17:00 (1020 minutes).
    expect(statusOf(as("manager", { clockNow: "17:00" }), NIMAL))
      .toBe("absent");
    expect(statusOf(as("manager", { clockNow: "17:30" }), NIMAL))
      .toBe("absent");
  });

  it("does not count a clock-in for a role that may not read the clock",
    () => {
      const s = run(as("it"), consent(NIMAL), clockIn(NIMAL, 480));
      expect(statusOf({ ...s, role: "it" }, NIMAL)).toBe("not-recorded");
    });
});

describe("the counts", () => {
  it("sum the statuses of the manager's team on the demo day", () => {
    const s = as("manager", { clockNow: "07:55" });
    expect(countsOf(teamOn(d, s, MANAGER))).toEqual({ total: 4, in: 3,
      late: 0, onLeave: 0, notRecorded: 1, absent: 0 });
  });
});
