import { describe, expect, it } from "vitest";
import {
  PIP_INITIAL,
  type PipAction,
  type PipPlan,
  type PipSlice,
  pipStatus,
  reducePip,
} from "../../src/perf/pip/state";

const HR = { by: "hr-1", role: "hr" } as const;
/** A second HR person signs the HR step of a plan HR-1 opened. */
const HR2 = { by: "hr-2", role: "hr" } as const;
const MGR = { by: "mgr-1", role: "manager" } as const;
const GM = { by: "gm-1", role: "gm" } as const;
const EMP = { by: "emp-1", role: "employee" } as const;
const TODAY = "2026-10-27";

const run = (s: PipSlice, ...as: PipAction[]): PipSlice =>
  as.reduce(reducePip, s);

/** HR opens a plan for emp-1 whose line manager is mgr-1. */
const opened = (s: PipSlice = PIP_INITIAL): PipSlice => reducePip(s, {
  type: "pip-open", employeeId: "emp-1", managerId: "mgr-1",
  reason: "  Missed the quarterly targets  ", startOn: "2026-10-01",
  support: ["one-to-one", " ", "training"], ...HR, at: TODAY,
});

const plan = (s: PipSlice): PipPlan => s.perfPlans[0] as PipPlan;

/** A plan with its outcome recorded by HR. */
const closed = (s: PipSlice = opened()): PipSlice => run(s, {
  type: "pip-close", planId: 1, outcome: "not-met", note: "Targets missed",
  ...HR, at: TODAY,
});

describe("opening a plan", () => {
  it("creates the plan with six reviews two weeks apart", () => {
    const s = opened();
    const p = plan(s);
    expect(s.nextPipPlan).toBe(2);
    expect(p.employeeId).toBe("emp-1");
    expect(p.managerId).toBe("mgr-1");
    expect(p.openedBy).toBe("hr-1");
    expect(p.reason).toBe("Missed the quarterly targets");
    expect(p.support).toEqual(["one-to-one", "training"]);
    expect(p.reviews.map((r) => r.due)).toEqual([
      "2026-10-15", "2026-10-29", "2026-11-12", "2026-11-26",
      "2026-12-10", "2026-12-24",
    ]);
    expect(p.history).toEqual([{ at: TODAY, by: "hr-1", kind: "open",
      detail: "" }]);
    expect(pipStatus(p)).toBe("open");
  });

  it("lets a line manager open a plan for their own report only", () => {
    const s = reducePip(PIP_INITIAL, { type: "pip-open",
      employeeId: "emp-1", managerId: "mgr-1", reason: "Reason",
      startOn: "2026-10-01", support: [], ...MGR, at: TODAY });
    expect(s.perfPlans).toHaveLength(1);
    const other = reducePip(PIP_INITIAL, { type: "pip-open",
      employeeId: "emp-1", managerId: "mgr-2", reason: "Reason",
      startOn: "2026-10-01", support: [], ...MGR, at: TODAY });
    expect(other).toBe(PIP_INITIAL);
  });

  it("refuses the General manager, the employee and a self plan", () => {
    const base = { type: "pip-open" as const, employeeId: "emp-1",
      managerId: "mgr-1", reason: "Reason", startOn: "2026-10-01",
      support: [], at: TODAY };
    expect(reducePip(PIP_INITIAL, { ...base, ...GM })).toBe(PIP_INITIAL);
    expect(reducePip(PIP_INITIAL, { ...base, ...EMP })).toBe(PIP_INITIAL);
    expect(reducePip(PIP_INITIAL, { ...base, by: "emp-1", role: "hr" }))
      .toBe(PIP_INITIAL);
  });

  it("refuses a second live plan for the same person", () => {
    const s = opened();
    expect(opened(s)).toBe(s);
    const done = closed(s);
    const signed = run(done,
      { type: "pip-signoff", planId: 1, step: "manager", ...GM, at: TODAY },
      { type: "pip-signoff", planId: 1, step: "hr", ...HR2, at: TODAY });
    expect(pipStatus(plan(signed))).toBe("signed");
    expect(opened(signed).perfPlans).toHaveLength(2);
  });

  it("refuses an empty reason or a start that is not a day", () => {
    const a = { type: "pip-open" as const, employeeId: "emp-1",
      managerId: "mgr-1", support: [], ...HR, at: TODAY };
    expect(reducePip(PIP_INITIAL, { ...a, reason: "  ",
      startOn: "2026-10-01" })).toBe(PIP_INITIAL);
    expect(reducePip(PIP_INITIAL, { ...a, reason: "x",
      startOn: "2026-02-30" })).toBe(PIP_INITIAL);
  });
});

describe("goals and reviews", () => {
  it("adds a goal with a measure and a due date", () => {
    const s = run(opened(), { type: "pip-goal-add", planId: 1,
      title: "Close 40 cases a week", measure: "Weekly count",
      due: "2026-11-30", ...MGR, at: TODAY });
    expect(plan(s).goals).toEqual([{ id: 1, title: "Close 40 cases a week",
      measure: "Weekly count", due: "2026-11-30" }]);
    expect(plan(s).history.at(-1)?.kind).toBe("goal");
  });

  it("refuses a goal from the employee or with no due date", () => {
    const s = opened();
    const emp = { type: "pip-goal-add" as const, planId: 1, title: "x",
      measure: "y", due: "2026-11-30", at: TODAY };
    expect(reducePip(s, { ...emp, ...EMP })).toBe(s);
    expect(reducePip(s, { ...emp, ...MGR, due: "" })).toBe(s);
  });

  it("records a review held on or before today, with its note", () => {
    const s = run(opened(), { type: "pip-review-save", planId: 1,
      reviewId: 1, heldOn: "2026-10-15", note: " Progressing ", ...MGR,
      at: TODAY });
    expect(plan(s).reviews[0]).toEqual({ id: 1, due: "2026-10-15",
      heldOn: "2026-10-15", note: "Progressing" });
  });

  it("refuses a review held in the future", () => {
    const s = opened();
    expect(reducePip(s, { type: "pip-review-save", planId: 1, reviewId: 2,
      heldOn: "2026-11-30", note: "", ...HR, at: TODAY })).toBe(s);
  });

  it("refuses a review saved by the employee", () => {
    const s = opened();
    expect(reducePip(s, { type: "pip-review-save", planId: 1, reviewId: 1,
      heldOn: "2026-10-15", note: "", ...EMP, at: TODAY })).toBe(s);
  });
});

describe("the employee's acknowledgement and reply", () => {
  it("records the acknowledgement once, by the employee", () => {
    const s = run(opened(), { type: "pip-ack", planId: 1, ...EMP,
      at: TODAY });
    expect(plan(s).ack).toEqual({ on: TODAY });
    expect(reducePip(s, { type: "pip-ack", planId: 1, ...EMP,
      at: TODAY })).toBe(s);
  });

  it("refuses an acknowledgement from the manager", () => {
    const s = opened();
    expect(reducePip(s, { type: "pip-ack", planId: 1, ...MGR, at: TODAY }))
      .toBe(s);
  });

  it("keeps the written reply, dated, once", () => {
    const s = run(opened(), { type: "pip-reply", planId: 1,
      text: "  I disagree with the second goal.  ", ...EMP, at: TODAY });
    expect(plan(s).reply).toEqual({ text: "I disagree with the second goal.",
      on: TODAY });
    const again = reducePip(s, { type: "pip-reply", planId: 1,
      text: "Another", ...EMP, at: TODAY });
    expect(again).toBe(s);
  });

  it("refuses an empty reply and a reply from HR", () => {
    const s = opened();
    expect(reducePip(s, { type: "pip-reply", planId: 1, text: " ", ...EMP,
      at: TODAY })).toBe(s);
    expect(reducePip(s, { type: "pip-reply", planId: 1, text: "x", ...HR,
      at: TODAY })).toBe(s);
  });
});

describe("outcome and the sign-off chain", () => {
  it("records the outcome with a summary", () => {
    const s = closed();
    expect(plan(s).outcome).toBe("not-met");
    expect(plan(s).outcomeNote).toBe("Targets missed");
    expect(plan(s).closedOn).toBe(TODAY);
    expect(pipStatus(plan(s))).toBe("awaiting-signoff");
  });

  it("refuses an outcome that is not one of the three", () => {
    const s = opened();
    const bad = { type: "pip-close" as const, planId: 1, note: "x", ...HR,
      at: TODAY, outcome: "maybe" as unknown as "met" };
    expect(reducePip(s, bad)).toBe(s);
  });

  it("refuses a second outcome", () => {
    const s = closed();
    expect(reducePip(s, { type: "pip-close", planId: 1, outcome: "met",
      note: "Changed", ...HR, at: TODAY })).toBe(s);
  });

  it("signs the manager step first, then HR, and is then final", () => {
    const c = closed();
    expect(reducePip(c, { type: "pip-signoff", planId: 1, step: "hr",
      ...HR2, at: TODAY })).toBe(c);
    const m = run(c, { type: "pip-signoff", planId: 1, step: "manager",
      ...GM, at: TODAY });
    expect(plan(m).signoffs).toEqual([{ step: "manager", by: "gm-1",
      role: "gm", on: TODAY }]);
    const h = run(m, { type: "pip-signoff", planId: 1, step: "hr", ...HR2,
      at: TODAY });
    expect(pipStatus(plan(h))).toBe("signed");
    expect(run(h, { type: "pip-goal-add", planId: 1, title: "x",
      measure: "y", due: "2026-11-30", ...MGR, at: TODAY })).toBe(h);
    expect(run(h, { type: "pip-signoff", planId: 1, step: "hr", ...HR,
      at: TODAY })).toBe(h);
  });

  it("does not let the author of the plan sign it", () => {
    const s = opened();
    const byMgr = run(s, { type: "pip-open", employeeId: "emp-2",
      managerId: "mgr-1", reason: "r", startOn: "2026-10-01", support: [],
      ...MGR, at: TODAY });
    const c = run(byMgr, { type: "pip-close", planId: 2, outcome: "met",
      note: "ok", ...MGR, at: TODAY });
    // The manager authored plan 2; the manager cannot sign it.
    expect(reducePip(c, { type: "pip-signoff", planId: 2, step: "manager",
      ...MGR, at: TODAY })).toBe(c);
    const g = run(c, { type: "pip-signoff", planId: 2, step: "manager",
      ...GM, at: TODAY });
    expect(g.perfPlans[1]?.signoffs).toHaveLength(1);
  });

  it("does not let one person sign both steps", () => {
    const m = run(closed(), { type: "pip-signoff", planId: 1,
      step: "manager", ...GM, at: TODAY });
    expect(reducePip(m, { type: "pip-signoff", planId: 1, step: "hr",
      ...GM, at: TODAY })).toBe(m);
  });

  it("refuses a sign-off from the employee", () => {
    const c = closed();
    expect(reducePip(c, { type: "pip-signoff", planId: 1, step: "manager",
      ...EMP, at: TODAY })).toBe(c);
  });
});

describe("the history", () => {
  it("adds a dated line for every change, in order", () => {
    const s = run(opened(),
      { type: "pip-goal-add", planId: 1, title: "x", measure: "y",
        due: "2026-11-30", ...MGR, at: TODAY },
      { type: "pip-ack", planId: 1, ...EMP, at: TODAY },
      { type: "pip-close", planId: 1, outcome: "extended", note: "n",
        ...HR, at: TODAY });
    expect(plan(s).history.map((h) => h.kind))
      .toEqual(["open", "goal", "ack", "close"]);
    expect(plan(s).history.at(-1)?.detail).toBe("extended");
  });

  it("leaves a refused change out of the history", () => {
    const s = opened();
    const refused = reducePip(s, { type: "pip-ack", planId: 1, ...MGR,
      at: TODAY });
    expect(plan(refused).history).toHaveLength(1);
  });
});
