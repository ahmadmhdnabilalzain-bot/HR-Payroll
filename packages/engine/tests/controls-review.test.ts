import { describe, expect, it } from "vitest";
import {
  accessExpired, accountsDue, auditorPeriodRefusal, chooseReviewer,
  escalationDue, periodLabel, readOnlyViolations, reminderDue,
  reviewComplete, reviewDue, reviewDueOn, reviewSettings,
  summariseOutcomes,
} from "../src/controls/review";
import { CONTROLS_PACK } from "../src/rules/controls-pack";
import { AR, EN } from "../src/controls/messages";

const s = reviewSettings(CONTROLS_PACK);
const slots = (m: string) => [...m.matchAll(/\{(\w+)\}/g)]
  .map((x) => x[1]).sort();

describe("period and due date", () => {
  it("labels the period by cadence", () => {
    expect(periodLabel("2026-11-30", 3)).toBe("2026 Q4");
    expect(periodLabel("2026-03-31", 3)).toBe("2026 Q1");
    expect(periodLabel("2026-11-30", 1)).toBe("2026-11");
    expect(periodLabel("2026-07-01", 6)).toBe("2026 H2");
    expect(periodLabel("2026-06-30", 6)).toBe("2026 H1");
    expect(periodLabel("2026-11-30", 12)).toBe("2026");
  });
  it("a review is due until one starts in the period", () => {
    expect(reviewDue(["2026 Q3"], "2026-11-30", 3)).toBe(true);
    expect(reviewDue(["2026 Q3", "2026 Q4"], "2026-11-30", 3)).toBe(false);
  });
  it("gives reviewers 21 days by default", () => {
    expect(s.reviewDays).toBe(21);
    expect(reviewDueOn("2026-12-01", s.reviewDays)).toBe("2026-12-22");
  });
});

describe("who reviews", () => {
  const c = { dataOwnerId: null, managerId: "m", ownerId: "o",
    administratorIds: ["o", "x"] };
  it("prefers the data owner, then the manager, then the owner", () => {
    expect(chooseReviewer("p", { ...c, dataOwnerId: "d" }))
      .toEqual({ reviewerId: "d", basis: "DATA_OWNER" });
    expect(chooseReviewer("p", c))
      .toEqual({ reviewerId: "m", basis: "LINE_MANAGER" });
    expect(chooseReviewer("p", { ...c, managerId: null }))
      .toEqual({ reviewerId: "o", basis: "REVIEW_OWNER" });
  });
  it("never lets a person review their own access", () => {
    expect(chooseReviewer("m", c)?.reviewerId).toBe("o");
    expect(chooseReviewer("o", { ...c, managerId: null })?.reviewerId)
      .toBe("x");
    expect(chooseReviewer("o", { ...c, managerId: null,
      administratorIds: ["o"] })).toBeNull();
  });
});

describe("temporary access", () => {
  it("refuses a past end and one beyond the limit", () => {
    expect(auditorPeriodRefusal("2026-11-30", "2026-11-30", 180))
      .toBe("AUDITOR_END_NOT_FUTURE");
    expect(auditorPeriodRefusal("2027-06-01", "2026-11-30", 180))
      .toBe("AUDITOR_TOO_LONG");
    expect(auditorPeriodRefusal("2027-05-29", "2026-11-30", 180))
      .toBeNull();
  });
  it("expires on its last day", () => {
    expect(accessExpired(null, "2026-11-30")).toBe(false);
    expect(accessExpired("2026-11-30", "2026-11-30")).toBe(true);
    expect(accessExpired("2026-12-01", "2026-11-30")).toBe(false);
  });
  it("lists rights that are not read-only", () => {
    const ok = ["people.view", "audit.view", "self.view-own"];
    expect(readOnlyViolations(ok, s.readOnlyPermissions)).toEqual([]);
    expect(readOnlyViolations([...ok, "pay.approve", "*"],
      s.readOnlyPermissions)).toEqual(["pay.approve", "*"]);
  });
});

describe("reminders and escalation", () => {
  it("reminds after the quiet days", () => {
    const item = { remindedOn: null, createdOn: "2026-11-01" };
    expect(reminderDue(item, 7, "2026-11-07")).toBe(false);
    expect(reminderDue(item, 7, "2026-11-08")).toBe(true);
    expect(reminderDue({ ...item, remindedOn: "2026-11-05" }, 7,
      "2026-11-08")).toBe(false);
  });
  it("escalates a day after the due date, once", () => {
    const open = { escalatedOn: null };
    expect(escalationDue(open, "2026-11-10", "2026-11-11")).toBe(false);
    expect(escalationDue(open, "2026-11-10", "2026-11-12")).toBe(true);
    expect(escalationDue({ escalatedOn: "2026-11-12" }, "2026-11-10",
      "2026-11-20")).toBe(false);
  });
});

describe("accounts due for review", () => {
  const base = { roleIds: ["x"], createdOn: "2025-06-01" };
  const accounts = [
    { ...base, id: "fresh", lastSignInOn: "2026-11-27T09:00:00+04:00",
      lastReviewedOn: "2026-10-05" },
    { ...base, id: "unreviewed", lastSignInOn: "2026-11-27",
      lastReviewedOn: "2026-08-10" },
    { ...base, id: "stale", lastSignInOn: "2026-08-01",
      lastReviewedOn: "2026-10-05" },
    { ...base, id: "never", lastSignInOn: null, lastReviewedOn: null },
  ];
  it("lists unused and stale first, then the unreviewed", () => {
    const due = accountsDue(accounts, s, "2026-11-30");
    expect(due.map((d) => [d.id, d.reason])).toEqual([
      ["stale", "STALE"], ["never", "NEVER_SIGNED_IN"],
      ["unreviewed", "NOT_REVIEWED"]]);
    expect(due[0]?.days).toBe(121);
  });
  it("lists nothing when all are fresh and reviewed", () => {
    expect(accountsDue(accounts.slice(0, 1), s, "2026-11-30")).toEqual([]);
  });
});

describe("outcomes", () => {
  it("counts decisions and finishes when none is open", () => {
    const c = summariseOutcomes(["a", "b", "c", "d"],
      { a: "KEEP", b: "NARROW", c: "REMOVE" });
    expect(c).toEqual({ keep: 1, narrow: 1, remove: 1, open: 1 });
    expect(reviewComplete(c)).toBe(false);
    expect(reviewComplete(summariseOutcomes(["a"], { a: "KEEP" })))
      .toBe(true);
  });
});

describe("messages", () => {
  it("English and Arabic have the same keys and placeholders", () => {
    expect(Object.keys(AR).sort()).toEqual(Object.keys(EN).sort());
    for (const k of Object.keys(EN) as (keyof typeof EN)[]) {
      expect(slots(AR[k])).toEqual(slots(EN[k]));
    }
  });
});
