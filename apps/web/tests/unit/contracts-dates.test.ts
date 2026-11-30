import { describe, expect, it } from "vitest";
import {
  addDays, addMonths, daysBetween, endOfTerm, isIso, monthKey, noticeDate,
  remindDue, renewalDefault, reminderDate, termCheck, termMonths,
} from "../../src/contracts/dates";

describe("contract date maths", () => {
  it("knows real days", () => {
    expect(isIso("2026-02-28")).toBe(true);
    expect(isIso("2026-02-29")).toBe(false);
    expect(isIso("2028-02-29")).toBe(true);
    expect(isIso("2026-13-01")).toBe(false);
    expect(isIso("26-01-01")).toBe(false);
    expect(isIso("1999-01-01")).toBe(false);
  });

  it("adds and counts days across month and year ends", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
    expect(addDays("2028-03-01", -1)).toBe("2028-02-29");
    expect(daysBetween("2026-10-27", "2026-11-26")).toBe(30);
    expect(daysBetween("2026-11-26", "2026-10-27")).toBe(-30);
    expect(daysBetween("2026-10-27", "2026-10-27")).toBe(0);
  });

  it("adds months and clamps to the month's end", () => {
    expect(addMonths("2026-01-31", 1)).toBe("2026-02-28");
    expect(addMonths("2026-11-30", 3)).toBe("2027-02-28");
    expect(addMonths("2026-10-27", 12)).toBe("2027-10-27");
    expect(addMonths("2026-01-15", -2)).toBe("2025-11-15");
  });

  it("a term ends the day before its anniversary", () => {
    expect(endOfTerm("2026-11-15", 12)).toBe("2027-11-14");
    expect(endOfTerm("2026-01-01", 1)).toBe("2026-01-31");
    expect(endOfTerm("2026-01-31", 1)).toBe("2026-02-27");
  });

  it("counts whole months in a term and agrees with endOfTerm", () => {
    expect(termMonths("2026-11-15", "2027-11-14")).toBe(12);
    expect(termMonths("2026-01-01", "2026-01-31")).toBe(1);
    expect(termMonths("2026-01-01", "2026-01-15")).toBe(0);
    for (const [s, m] of [["2026-03-01", 6], ["2026-08-31", 24],
      ["2027-01-10", 1]] as const) {
      expect(termMonths(s, endOfTerm(s, m))).toBe(m);
    }
  });

  it("works out the notice date and the reminder days", () => {
    expect(noticeDate("2026-12-20", 30)).toBe("2026-11-20");
    expect(renewalDefault("2026-12-31")).toBe("2027-01-01");
    expect(reminderDate("2026-11-20", 14)).toBe("2026-11-06");
    expect(remindDue("2026-11-20", 14, "2026-11-05")).toBe(false);
    expect(remindDue("2026-11-20", 14, "2026-11-06")).toBe(true);
    expect(monthKey("2026-11-20")).toBe("2026-11");
  });

  it("checks that the dates agree", () => {
    expect(termCheck("2026-01-01", "2026-12-31", 30, 12))
      .toEqual({ ok: true, why: null });
    expect(termCheck("2026-02-30", "2026-12-31", 30, 12).why)
      .toBe("start");
    expect(termCheck("2026-01-01", "bad", 30, 12).why).toBe("end");
    expect(termCheck("2026-06-01", "2026-05-31", 30, 12).why)
      .toBe("order");
    expect(termCheck("2026-01-01", "2026-12-31", -1, 12).why)
      .toBe("notice");
    expect(termCheck("2026-01-01", "2026-12-31", 366, 12).why)
      .toBe("notice");
    expect(termCheck("2026-01-01", "2026-12-31", 30, 0).why)
      .toBe("months");
  });
});
