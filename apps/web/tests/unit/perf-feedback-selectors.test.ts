import { describe, expect, it } from "vitest";
import {
  canSeeConcern,
  canSeeEntry,
  feedbackCountsFor,
  feedbackEvidence,
  feedFor,
  type RosterView,
} from "../../src/perf/feedback/selectors";
import {
  FEEDBACK_INITIAL,
  type FeedbackConcern,
  type FeedbackEntry,
  type FeedbackSlice,
} from "../../src/perf/feedback/state";

// emp-010 is HR, emp-020 manages emp-001 and emp-002, emp-001 is the
// report, emp-002 another report, emp-003 is a colleague outside the team.
const reports: Record<string, string[]> = {
  "emp-020": ["emp-001", "emp-002"],
};
const roster: RosterView = {
  people: { asOf: "2026-12-01" },
  grades: { reportsTo: (id) => {
    const mgr = id === "emp-001" || id === "emp-002" ? "emp-020" : null;
    if (mgr === null && reports[id] === undefined) return null;
    return { manager: mgr === null ? null : { employeeId: mgr },
      directReportIds: reports[id] ?? [] };
  } },
};
const managerOf = (id: string) =>
  roster.grades.reportsTo(id)?.manager?.employeeId ?? null;

const entry = (over: Partial<FeedbackEntry>): FeedbackEntry => ({
  id: 1, fromId: "emp-002", toId: "emp-001", kind: "praise",
  text: "Great work.", valueIds: [], goalId: null,
  visibility: "manager", on: "2026-11-20", requestId: null, ...over,
});
const slice = (perfFeedback: FeedbackEntry[],
  perfConcerns: FeedbackConcern[] = []): FeedbackSlice =>
  ({ ...FEEDBACK_INITIAL, perfFeedback, perfConcerns, nextFeedback: 99 });

const me = (id: string, role: "hr" | "gm" | "manager" | "employee") =>
  ({ id, role });

describe("feedback visibility", () => {
  const priv = entry({ id: 1, visibility: "private" });
  const shared = entry({ id: 2, visibility: "manager" });

  it("a private entry is seen by the recipient only", () => {
    expect(canSeeEntry(priv, me("emp-001", "employee"), managerOf)).toBe(true);
    expect(canSeeEntry(priv, me("emp-020", "manager"), managerOf)).toBe(false);
    expect(canSeeEntry(priv, me("emp-010", "hr"), managerOf)).toBe(false);
  });

  it("a manager-visible entry is seen by the recipient, their manager and HR",
    () => {
      expect(canSeeEntry(shared, me("emp-001", "employee"), managerOf))
        .toBe(true);
      expect(canSeeEntry(shared, me("emp-020", "manager"), managerOf))
        .toBe(true);
      expect(canSeeEntry(shared, me("emp-010", "hr"), managerOf)).toBe(true);
      expect(canSeeEntry(shared, me("emp-003", "employee"), managerOf))
        .toBe(false);
    });

  it("a private entry is left out of the manager's view of a feed", () => {
    const s = slice([priv, shared]);
    const feed = feedFor(s, "emp-001", me("emp-020", "manager"), managerOf);
    expect(feed.received.map((r) => r.entry.id)).toEqual([2]);
  });

  it("the giver of a private entry reads what they wrote, in full", () => {
    const s = slice([priv]);
    const feed = feedFor(s, "emp-002", me("emp-002", "employee"), managerOf);
    expect(feed.given).toHaveLength(1);
    expect(feed.given[0]?.redacted).toBe(false);
    expect(feed.given[0]?.entry.text).toBe(priv.text);
  });

  it("a stranger sees neither a private entry nor a stub for it", () => {
    const s = slice([priv]);
    const feed = feedFor(s, "emp-001", me("emp-020", "manager"), managerOf);
    expect(feed.received).toEqual([]);
    expect(feed.given).toEqual([]);
  });

  it("the recipient sees their own feed in full", () => {
    const s = slice([priv, shared]);
    const feed = feedFor(s, "emp-001", me("emp-001", "employee"), managerOf);
    expect(feed.received.map((r) => r.redacted)).toEqual([false, false]);
  });

  it("a concern is HR's, and never shown to the person it names", () => {
    const c = { namedIds: ["emp-002", "emp-001"], byId: "emp-003" };
    expect(canSeeConcern(c as FeedbackConcern, me("emp-010", "hr")))
      .toBe(true);
    expect(canSeeConcern(c as FeedbackConcern, me("emp-001", "employee")))
      .toBe(false);
    expect(canSeeConcern(c as FeedbackConcern, me("emp-020", "manager")))
      .toBe(false);
    const named = { namedIds: ["emp-010"] };
    expect(canSeeConcern(named as FeedbackConcern, me("emp-010", "hr")))
      .toBe(false);
  });
});

describe("feedback exports", () => {
  it("counts manager-visible feedback per direct report in 90 days", () => {
    const s = slice([
      entry({ id: 1, toId: "emp-001", fromId: "emp-002", on: "2026-11-20" }),
      entry({ id: 2, toId: "emp-001", fromId: "emp-003", on: "2026-11-02",
        visibility: "private" }),
      entry({ id: 3, toId: "emp-002", fromId: "emp-001", on: "2026-10-15" }),
      entry({ id: 4, toId: "emp-001", fromId: "emp-002", on: "2026-08-01" }),
      entry({ id: 5, toId: "emp-001", fromId: "emp-002", on: "2026-09-03" }),
    ]);
    // emp-001 received 1 and 5 (2) and gave 3 (1); emp-002 received 3
    // (1) and gave 1 and 5 (2). Entry 2 is private, 4 is out of the 90 days.
    expect(feedbackCountsFor(s, "emp-020", roster)).toEqual([
      { employeeId: "emp-001", received: 2, given: 1 },
      { employeeId: "emp-002", received: 1, given: 2 },
    ]);
  });

  it("counts a report's manager-visible feedback given", () => {
    const s = slice([
      entry({ id: 1, fromId: "emp-001", toId: "emp-003", on: "2026-11-30" }),
      entry({ id: 2, fromId: "emp-001", toId: "emp-003", on: "2026-11-30",
        visibility: "private" }),
    ]);
    const rows = feedbackCountsFor(s, "emp-020", roster);
    expect(rows.find((r) => r.employeeId === "emp-001")?.given).toBe(1);
  });

  it("gives no counts for someone with no direct reports", () => {
    expect(feedbackCountsFor(slice([]), "emp-003", roster)).toEqual([]);
  });

  it("evidence is manager-visible, in the period, never private", () => {
    const s = slice([
      entry({ id: 1, on: "2026-03-10" }),
      entry({ id: 2, on: "2026-06-01", visibility: "private" }),
      entry({ id: 3, on: "2026-05-01" }),
      entry({ id: 4, on: "2026-07-01", toId: "emp-002" }),
      entry({ id: 5, on: "2026-06-30" }),
    ]);
    const ev = feedbackEvidence(s, "emp-001", "2026-04-01", "2026-06-30");
    expect(ev.map((e) => e.id)).toEqual([3, 5]);
  });
});
