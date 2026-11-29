import { describe, expect, it } from "vitest";
import {
  AS_OF,
  attendanceOn,
  buildDemoCompany,
  labourCards,
  nextMoment,
  peopleMoments,
  shiftsOn,
} from "../src/index";

const c = buildDemoCompany();

describe("home board selectors", () => {
  it("counts-everyone-employed-today-once", () => {
    const a = attendanceOn(c);
    expect(a.date.iso).toBe(AS_OF);
    expect(a.total).toBe(30);
    expect(a.present + a.leave + a.absent + a.noRecord).toBe(a.total);
    expect(a.out.length).toBe(a.leave + a.absent + a.noRecord);
    expect(a.lateList.length).toBe(a.late);
  });

  it("marks-a-planted-late-arrival-as-late", () => {
    const a = attendanceOn(c, "2026-10-21");
    expect(a.lateList.map((p) => p.employeeId)).toContain("emp-008");
    expect(a.lateList[0]?.clockIn).toBe("08:47");
  });

  it("puts-everyone-in-a-shift-today", () => {
    const s = shiftsOn(c);
    expect(s.reduce((n, x) => n + x.people, 0)).toBe(attendanceOn(c).total);
    expect(s.every((x) => x.hours.length > 0)).toBe(true);
  });

  it("lists-labour-cards-soonest-first", () => {
    const l = labourCards(c);
    expect(l[0]?.daysLeft).toBe(12);
    expect(l.map((x) => x.daysLeft)).toEqual(
      [...l.map((x) => x.daysLeft)].sort((a, b) => a - b));
  });

  it("finds-the-week's-moments-and-the-next-anniversary", () => {
    const week = peopleMoments(c);
    expect(week.map((m) => m.kind)).toEqual(["birthday", "birthday"]);
    expect(week.every((m) => m.daysAway >= 0 && m.daysAway < 7))
      .toBe(true);
    const next = nextMoment(c, "anniversary");
    expect(next?.daysAway).toBeGreaterThanOrEqual(7);
    expect(next?.years).toBeGreaterThan(0);
  });
});
