import { describe, expect, it } from "vitest";
import { fils } from "@payroll/engine";
import type { LedgerEvent } from "../../src/ledger/state";
import {
  periodOf,
  lastDayOf,
  pensionMemo,
  planPensionJournal,
  whyNotPensionJournal,
} from "../../src/pension/journal";
import type { PensionView } from "../../src/pension/model";
import {
  PENSION_INITIAL,
  journalsOf,
  reducePension,
  type PensionAction,
} from "../../src/pension/state";

/**
 * The pension journal (LEDGER 24cx, follow-on). A hand-built view with
 * exact fils figures, so every amount is known to the fils.
 */
const ON = "2026-12-01";
const BY_PREPARER = "emp-002";

const viewOf = (over: {
  computePension?: boolean;
  year?: number;
  month?: number;
  employee?: bigint;
  employer?: bigint;
  pensionComputed?: number;
} = {}): PensionView => ({
  settings: { computePension: over.computePension ?? true,
    difcEmployer: false },
  year: over.year ?? 2026,
  month: over.month ?? 11,
  rows: [],
  totals: {
    employee: fils(over.employee ?? 123456789n),
    employerPayable: fils(over.employer ?? 987654321n),
    govSupport: fils(0n),
    dews: fils(0n),
    pensionComputed: over.pensionComputed ?? 1,
    dewsComputed: 0,
    gccEmployer: fils(0n),
    gccEmployee: fils(0n),
    gccComputed: 0,
  },
});

const action = (period: string, on = ON): PensionAction => ({
  type: "pension", op: "journal", period, by: BY_PREPARER, on,
});

/** A period-ask and its sign-off, in the ledger's own log shape. */
const softClose = (period: string): LedgerEvent[] => [
  { kind: "period-ask", seq: 1, by: "emp-001", on: ON, period,
    to: "soft-closed", reason: "Month end", posted: [] },
  { kind: "period-decide", seq: 2, by: "emp-002", on: ON, of: 1,
    verdict: "sign", note: "" },
];

describe("pension journal: balances to the fils", () => {
  it("debits equal credits for odd fils amounts", () => {
    const plan = planPensionJournal(viewOf());
    expect(plan).not.toBeNull();
    const lines = plan!.draft.lines;
    const debit = lines.reduce((s, l) => s + l.debit, 0n);
    const credit = lines.reduce((s, l) => s + l.credit, 0n);
    expect(debit).toBe(credit);
    expect(debit).toBe(123456789n + 987654321n);
  });

  it("every amount is a bigint", () => {
    const plan = planPensionJournal(viewOf())!;
    for (const l of plan.draft.lines) {
      expect(typeof l.debit).toBe("bigint");
      expect(typeof l.credit).toBe("bigint");
    }
    expect(typeof plan.employer).toBe("bigint");
    expect(typeof plan.employee).toBe("bigint");
  });

  it("the employer share is on 5110 and the credits on 2140 add up", () => {
    const plan = planPensionJournal(viewOf())!;
    const expense = plan.draft.lines.find((l) => l.account === "5110");
    expect(expense?.debit).toBe(987654321n);
    expect(expense?.credit).toBe(0n);
    const payable = plan.draft.lines.filter((l) => l.account === "2140");
    expect(payable.every((l) => l.debit === 0n)).toBe(true);
    const total = payable.reduce((s, l) => s + l.credit, 0n);
    expect(total).toBe(123456789n + 987654321n);
  });

  it("a zero employee share drops its lines and still balances", () => {
    const plan = planPensionJournal(viewOf({ employee: 0n,
      employer: 500n }))!;
    expect(plan.employee).toBe(0n);
    expect(plan.draft.lines.map((l) => l.account)).toEqual(["5110",
      "2140"]);
    const debit = plan.draft.lines.reduce((s, l) => s + l.debit, 0n);
    const credit = plan.draft.lines.reduce((s, l) => s + l.credit, 0n);
    expect(debit).toBe(500n);
    expect(credit).toBe(500n);
    for (const l of plan.draft.lines) {
      expect(typeof l.debit).toBe("bigint");
      expect(typeof l.credit).toBe("bigint");
    }
  });

  it("dates the draft to the last day of the run's month", () => {
    expect(periodOf(2026, 11)).toBe("2026-11");
    expect(lastDayOf(2026, 11)).toBe("2026-11-30");
    expect(lastDayOf(2026, 2)).toBe("2026-02-28");
    expect(lastDayOf(2028, 2)).toBe("2028-02-29");
    expect(planPensionJournal(viewOf())!.draft.date).toBe("2026-11-30");
  });
});

describe("pension journal: once a month", () => {
  it("records the period once and leaves a second op unchanged", () => {
    const s1 = reducePension(PENSION_INITIAL, action("2026-11"));
    expect(journalsOf(s1)).toHaveLength(1);
    expect(journalsOf(s1)[0]?.period).toBe("2026-11");
    const s2 = reducePension(s1, action("2026-11", "2026-12-02"));
    expect(s2).toBe(s1);
    expect(journalsOf(s2)).toHaveLength(1);
  });

  it("refuses the same month again in the journal check", () => {
    const s1 = reducePension(PENSION_INITIAL, action("2026-11"));
    expect(whyNotPensionJournal(viewOf(), journalsOf(s1), []))
      .toBe("pension-already");
  });

  it("still allows a different month", () => {
    const s1 = reducePension(PENSION_INITIAL, action("2026-11"));
    const dec = viewOf({ month: 12, year: 2026 });
    expect(whyNotPensionJournal(dec, journalsOf(s1), [])).toBeNull();
    const s2 = reducePension(s1, action("2026-12"));
    expect(journalsOf(s2).map((j) => j.period)).toEqual(["2026-11",
      "2026-12"]);
  });
});

describe("pension journal: refused in a closed month", () => {
  it("a run in a closed month gives the ledger's closed-month reason", () => {
    // September 2026 is closed in the demo (CLOSED_BEFORE is October).
    const view = viewOf({ month: 9 });
    expect(planPensionJournal(view)!.draft.date).toBe("2026-09-30");
    expect(whyNotPensionJournal(view, [], [])).toBe("closed-month");
  });

  it("a soft-closed month gives the soft-closed reason", () => {
    const view = viewOf({ month: 10 });
    const w = whyNotPensionJournal(view, [], softClose("2026-10"));
    expect(["soft-closed-month", "closed-month"]).toContain(w);
    expect(w).not.toBeNull();
  });
});

describe("pension journal: nothing when the switch is off", () => {
  it("is refused as pension-off with no plan", () => {
    const view = viewOf({ computePension: false });
    expect(planPensionJournal(view)).toBeNull();
    expect(whyNotPensionJournal(view, [], [])).toBe("pension-off");
  });

  it("has no journals in a fresh state", () => {
    expect(journalsOf(PENSION_INITIAL)).toEqual([]);
    expect(PENSION_INITIAL.pension.journals).toBeUndefined();
  });

  it("with no computed row there is nothing to post", () => {
    const view = viewOf({ pensionComputed: 0 });
    expect(planPensionJournal(view)).toBeNull();
    expect(whyNotPensionJournal(view, [], [])).toBe("pension-nothing");
  });
});

describe("pension journal: the exact refusals and the balance", () => {
  it("a soft-closed month refuses with soft-closed-month exactly", () => {
    const view = viewOf({ month: 10 });
    expect(whyNotPensionJournal(view, [], softClose("2026-10")))
      .toBe("soft-closed-month");
  });

  it("a closed month refuses with closed-month exactly", () => {
    expect(whyNotPensionJournal(viewOf({ month: 9 }), [], []))
      .toBe("closed-month");
  });

  it("the lines balance in fils for each set of figures", () => {
    const figures: [bigint, bigint][] = [[1n, 1n],
      [123456789n, 987654321n], [99n, 1n]];
    for (const [employee, employer] of figures) {
      const plan = planPensionJournal(viewOf({ employee, employer }))!;
      const debit = plan.draft.lines.reduce((s, l) => s + l.debit, 0n);
      const credit = plan.draft.lines.reduce((s, l) => s + l.credit, 0n);
      expect(debit, `${employee}/${employer}`).toBe(credit);
      expect(debit, `${employee}/${employer}`).toBe(employee + employer);
    }
  });

  it("the memo names the period", () => {
    const plan = planPensionJournal(viewOf())!;
    expect(plan.draft.memo).toBe("Pension journal 2026-11");
    expect(plan.draft.memo).toContain(plan.period);
    expect(pensionMemo(plan.period)).toBe(plan.draft.memo);
  });
});
