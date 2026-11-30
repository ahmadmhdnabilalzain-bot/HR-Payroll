import { describe, expect, it } from "vitest";
import {
  addDays,
  addMonths,
  daysBetween,
  isoValid,
  nudgeSchedule,
  renewalDates,
  renewalStatus,
} from "../src/crm";

describe("crm dates", () => {
  it("validates ISO days", () => {
    expect(isoValid("2024-02-29")).toBe(true);
    expect(isoValid("2026-02-29")).toBe(false);
    expect(isoValid("2026-13-01")).toBe(false);
    expect(isoValid("2026-1-01")).toBe(false);
  });
  it("adds days across month, year and leap boundaries", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2024-02-28", 1)).toBe("2024-02-29");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
    expect(addDays("2026-11-30", 0)).toBe("2026-11-30");
  });
  it("clamps month ends", () => {
    expect(addMonths("2026-01-31", 1)).toBe("2026-02-28");
    expect(addMonths("2024-01-31", 1)).toBe("2024-02-29");
    expect(addMonths("2026-11-30", 3)).toBe("2027-02-28");
    expect(addMonths("2026-01-15", -2)).toBe("2025-11-15");
  });
  it("handles leap day and +12", () => {
    expect(addMonths("2024-02-29", 12)).toBe("2025-02-28");
    expect(addMonths("2024-02-29", 48)).toBe("2028-02-29");
    expect(addMonths("2026-05-17", 12)).toBe("2027-05-17");
  });
  it("counts days between", () => {
    expect(daysBetween("2026-01-01", "2026-12-31")).toBe(364);
    expect(daysBetween("2026-03-01", "2026-02-01")).toBe(-28);
    expect(daysBetween("2024-02-28", "2024-03-01")).toBe(2);
  });
  it("throws on a bad date", () => {
    expect(() => addDays("nope", 1)).toThrow(RangeError);
  });
});

describe("renewals", () => {
  it("computes dueOn and remindOn", () => {
    expect(renewalDates("2026-01-31", 12, 30)).toEqual({
      dueOn: "2027-01-31",
      remindOn: "2027-01-01",
    });
  });
  const r = { dueOn: "2027-01-31", remindOn: "2027-01-01", state: "open" };
  it("moves through the statuses", () => {
    expect(renewalStatus(r, "2026-12-31")).toBe("not-due");
    expect(renewalStatus(r, "2027-01-01")).toBe("reminder");
    expect(renewalStatus(r, "2027-01-30")).toBe("reminder");
    expect(renewalStatus(r, "2027-01-31")).toBe("due");
    expect(renewalStatus(r, "2027-02-01")).toBe("overdue");
  });
  it("is closed unless open", () => {
    expect(renewalStatus({ ...r, state: "renewed" }, "2027-02-01")).toBe(
      "closed",
    );
  });
});

describe("nudgeSchedule", () => {
  const rule = { enabled: true, afterDays: 3, everyDays: 4, max: 2 };
  const q = {
    sentOn: "2026-11-01" as string | null,
    answeredOn: null as string | null,
    nudges: [] as string[],
    state: "sent",
  };
  it("first nudge after afterDays", () => {
    expect(nudgeSchedule(q, rule, "2026-11-03")).toEqual({
      due: false,
      n: 0,
      nextOn: "2026-11-04",
      why: "waiting",
    });
    expect(nudgeSchedule(q, rule, "2026-11-04").why).toBe("due");
    expect(nudgeSchedule(q, rule, "2026-11-04").due).toBe(true);
  });
  it("repeat counts from the LAST logged nudge", () => {
    const logged = { ...q, nudges: ["2026-11-04", "2026-11-20"].slice(0, 1) };
    expect(nudgeSchedule(logged, rule, "2026-11-07").why).toBe("waiting");
    const r = nudgeSchedule(logged, rule, "2026-11-08");
    expect(r).toEqual({ due: true, n: 1, nextOn: "2026-11-08", why: "due" });
    const late = { ...q, nudges: ["2026-11-04", "2026-11-12"] };
    expect(nudgeSchedule(late, { ...rule, max: 3 }, "2026-11-15").nextOn).toBe(
      "2026-11-16",
    );
  });
  it("stops at max", () => {
    const r = nudgeSchedule(
      { ...q, nudges: ["2026-11-04", "2026-11-08"] },
      rule,
      "2026-12-30",
    );
    expect(r).toEqual({ due: false, n: 2, nextOn: null, why: "max" });
  });
  it("answered, not sent and disabled", () => {
    expect(
      nudgeSchedule({ ...q, answeredOn: "2026-11-02" }, rule, "2026-12-01").why,
    ).toBe("answered");
    const draft = nudgeSchedule({ ...q, state: "draft" }, rule, "2026-12-01");
    expect(draft.why).toBe("not-sent");
    expect(nudgeSchedule({ ...q, sentOn: null }, rule, "2026-12-01").why).toBe(
      "not-sent",
    );
    expect(
      nudgeSchedule(q, { ...rule, enabled: false }, "2026-12-01").why,
    ).toBe("disabled");
  });
});
