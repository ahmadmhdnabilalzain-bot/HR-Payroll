import { describe, expect, it } from "vitest";
import {
  checkBalanced,
  draftFor,
  dueRuns,
  ledgerFils,
  recurDateWork,
  recurDaysIn,
  recurKey,
  recurNextRun,
  recurPostingDate,
  recurProblem,
  recurReverseKey,
  reversalDraft,
  type RecurTemplate,
} from "../src";

const f = ledgerFils;
const T: RecurTemplate = { id: "rt-1", name: "Office rent",
  memo: "Office rent", reason: "Fixed monthly rent", frequency: "monthly",
  start: "2026-01", end: null, dayRule: "last",
  lines: [{ account: "5010", debit: f(500000n), credit: f(0n), note: "" },
    { account: "2110", debit: f(0n), credit: f(500000n), note: "" }] };
const none = new Set<string>();

describe("recurring journal dates", () => {
  it("knows month lengths, February and leap years", () => {
    expect(recurDaysIn("2026-02")).toBe(28);
    expect(recurDaysIn("2028-02")).toBe(29);
    expect(recurDaysIn("2100-02")).toBe(28);
    expect(recurDaysIn("2000-02")).toBe(29);
    expect(recurDaysIn("2026-04")).toBe(30);
    expect(recurDaysIn("2026-12")).toBe(31);
  });

  it("puts the last-day rule on each month end", () => {
    expect(recurPostingDate(T, "2026-01")).toBe("2026-01-31");
    expect(recurPostingDate(T, "2026-02")).toBe("2026-02-28");
    expect(recurPostingDate(T, "2028-02")).toBe("2028-02-29");
    expect(recurPostingDate(T, "2026-11")).toBe("2026-11-30");
  });

  it("clamps day 31 to the month and says so", () => {
    const t = { ...T, dayRule: 31 };
    expect(recurPostingDate(t, "2026-02")).toBe("2026-02-28");
    expect(recurPostingDate(t, "2028-02")).toBe("2028-02-29");
    expect(recurPostingDate(t, "2026-04")).toBe("2026-04-30");
    expect(recurDateWork(t, "2026-02").clamped).toBe(true);
    expect(recurDateWork(t, "2026-03").clamped).toBe(false);
    expect(recurPostingDate({ ...T, dayRule: 15 }, "2026-02"))
      .toBe("2026-02-15");
  });

  it("dates a quarter at its end, or on a day of its first month", () => {
    const q = { ...T, frequency: "quarterly" as const };
    expect(recurPostingDate(q, "2026-01")).toBe("2026-03-31");
    expect(recurPostingDate(q, "2026-11")).toBe("2027-01-31");
    expect(recurPostingDate({ ...q, dayRule: 5 }, "2026-01"))
      .toBe("2026-01-05");
    expect(recurPostingDate({ ...T, frequency: "yearly" }, "2026-01"))
      .toBe("2026-12-31");
  });
});

describe("which runs are due", () => {
  it("is due only once its date has come", () => {
    expect(dueRuns(T, "2026-01-30", none)).toEqual([]);
    expect(dueRuns(T, "2026-01-31", none)).toEqual(["2026-01"]);
    expect(dueRuns({ ...T, dayRule: 5 }, "2026-01-05", none))
      .toEqual(["2026-01"]);
  });

  it("catches up on missed periods, each at most once", () => {
    const all = dueRuns(T, "2026-04-15", none);
    expect(all).toEqual(["2026-01", "2026-02", "2026-03"]);
    expect(dueRuns(T, "2026-04-15", new Set(["2026-01", "2026-03"])))
      .toEqual(["2026-02"]);
    expect(dueRuns(T, "2026-04-15", new Set(all))).toEqual([]);
    expect(new Set(all).size).toBe(all.length);
  });

  it("stops at the end month and steps by frequency", () => {
    expect(dueRuns({ ...T, end: "2026-02" }, "2026-12-31", none))
      .toEqual(["2026-01", "2026-02"]);
    const q = { ...T, frequency: "quarterly" as const };
    expect(dueRuns(q, "2026-12-31", none))
      .toEqual(["2026-01", "2026-04", "2026-07", "2026-10"]);
    expect(dueRuns({ ...T, frequency: "yearly" }, "2028-12-31", none))
      .toEqual(["2026-01", "2027-01", "2028-01"]);
  });

  it("names the next run, due or not", () => {
    expect(recurNextRun(T, "2026-01-10", none)).toBe("2026-01");
    expect(recurNextRun(T, "2026-01-10", new Set(["2026-01"])))
      .toBe("2026-02");
    expect(recurNextRun({ ...T, end: "2026-01" }, "2026-01-10",
      new Set(["2026-01"]))).toBeNull();
  });
});

describe("the journal a run makes", () => {
  it("is dated, worded with the period and balanced", () => {
    const d = draftFor(T, "2026-02");
    expect(d.date).toBe("2026-02-28");
    expect(d.memo).toContain("2026-02");
    expect(d.reason).toContain("Office rent");
    expect(d.reason).toContain("rt-1");
    expect(checkBalanced(d.lines)).toBe(500000n);
    expect(recurKey("rt-1", "2026-02")).toBe("rt-1:2026-02");
  });

  it("refuses a template that cannot be saved", () => {
    expect(recurProblem(T)).toBeNull();
    expect(recurProblem({ ...T, name: " " })).toBe("no-name");
    expect(recurProblem({ ...T, reason: "" })).toBe("no-reason");
    expect(recurProblem({ ...T, start: "2026-13" })).toBe("bad-start");
    expect(recurProblem({ ...T, end: "2025-12" }))
      .toBe("end-before-start");
    expect(recurProblem({ ...T, dayRule: 0 })).toBe("bad-day");
    expect(recurProblem({ ...T, dayRule: 32 })).toBe("bad-day");
    expect(recurProblem({ ...T, lines: [T.lines[0]!] }))
      .toBe("unbalanced");
    expect(recurProblem({ ...T, lines: [T.lines[0]!, { ...T.lines[1]!,
      credit: f(1n) }] })).toBe("unbalanced");
  });
});

describe("reversing a run", () => {
  const run = draftFor(T, "2026-10");
  it("swaps every line, keeps the balance and dates the reversal", () => {
    const r = reversalDraft(run, "2026-11-03", "2026-10");
    expect(r.date).toBe("2026-11-03");
    expect(r.memo).toBe("Reversal: Office rent (2026-10)");
    expect(r.lines.map((l) => [l.account, l.debit, l.credit])).toEqual(
      run.lines.map((l) => [l.account, l.credit, l.debit]));
    expect(() => checkBalanced(r.lines)).not.toThrow();
  });
  it("has its own key, apart from the run's", () => {
    expect(recurReverseKey("rt-1", "2026-10")).toBe("rt-1:2026-10:reverse");
    expect(recurReverseKey("rt-1", "2026-10")).not.toBe(
      recurKey("rt-1", "2026-10"));
  });
});
