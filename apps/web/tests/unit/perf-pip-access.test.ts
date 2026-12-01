import { describe, expect, it } from "vitest";
import {
  mayAnswer,
  mayManage,
  mayOpen,
  seesPlan,
  signBlock,
  type Who,
} from "../../src/perf/pip/rules";
import {
  PIP_INITIAL,
  type PipPlan,
  type PipSlice,
  reducePip,
} from "../../src/perf/pip/state";
import { lineManagerOf } from "../../src/perf/pip/view";

/** A plan for emp-1 under mgr-1, opened by HR. */
function planFor(s: PipSlice = PIP_INITIAL): PipPlan {
  const next = reducePip(s, { type: "pip-open", employeeId: "emp-1",
    managerId: "mgr-1", reason: "r", startOn: "2026-10-01", support: [],
    by: "hr-1", role: "hr", at: "2026-10-27" });
  return next.perfPlans[0] as PipPlan;
}

const who = (by: string, role: Who["role"]): Who => ({ by, role });
const SEATS: [string, Who][] = [
  ["HR", who("hr-1", "hr")],
  ["General manager", who("gm-1", "gm")],
  ["line manager", who("mgr-1", "manager")],
  ["another manager", who("mgr-2", "manager")],
  ["the employee", who("emp-1", "employee")],
  ["a peer employee", who("emp-2", "employee")],
  ["IT", who("it-1", "it")],
];

describe("who can see a plan", () => {
  const p = planFor();
  const expected: Record<string, boolean> = {
    "HR": true, "General manager": true, "line manager": true,
    "another manager": false, "the employee": true,
    "a peer employee": false, "IT": false,
  };
  for (const [seat, w] of SEATS) {
    it(`${seat} ${expected[seat] ? "sees" : "cannot see"} it`, () => {
      expect(seesPlan(p, w)).toBe(expected[seat]);
    });
  }

  it("a manager sees only the plans of their own reports", () => {
    const withOther = reducePip(PIP_INITIAL, { type: "pip-open",
      employeeId: "emp-1", managerId: "mgr-1", reason: "r",
      startOn: "2026-10-01", support: [], by: "hr-1", role: "hr",
      at: "2026-10-27" });
    const second = reducePip(withOther, { type: "pip-open",
      employeeId: "emp-9", managerId: "mgr-2", reason: "r",
      startOn: "2026-10-01", support: [], by: "hr-1", role: "hr",
      at: "2026-10-27" });
    const [mine] = withOther.perfPlans as PipPlan[];
    const [, theirs] = second.perfPlans as PipPlan[];
    expect(seesPlan(mine as PipPlan, who("mgr-1", "manager"))).toBe(true);
    expect(seesPlan(theirs as PipPlan, who("mgr-1", "manager"))).toBe(false);
    expect(seesPlan(theirs as PipPlan, who("mgr-2", "manager"))).toBe(true);
  });

  it("an employee sees only their own plan", () => {
    expect(seesPlan(planFor(), who("emp-2", "employee"))).toBe(false);
  });

  it("a manager with no line manager on the plan sees nothing", () => {
    const orphan = { ...p, managerId: null };
    expect(seesPlan(orphan, who("mgr-1", "manager"))).toBe(false);
  });
});

describe("who can open a plan", () => {
  it("lets HR open a plan for anyone but themselves", () => {
    expect(mayOpen("emp-1", "mgr-1", who("hr-1", "hr"))).toBe(true);
    expect(mayOpen("hr-1", null, who("hr-1", "hr"))).toBe(false);
  });

  it("lets the line manager open one for their own report only", () => {
    expect(mayOpen("emp-1", "mgr-1", who("mgr-1", "manager"))).toBe(true);
    expect(mayOpen("emp-1", "mgr-1", who("mgr-2", "manager"))).toBe(false);
    expect(mayOpen("emp-1", null, who("mgr-1", "manager"))).toBe(false);
  });

  it("does not let the General manager, IT or the employee open one", () => {
    for (const w of [who("gm-1", "gm"), who("it-1", "it"),
      who("emp-1", "employee")]) {
      expect(mayOpen("emp-2", "mgr-1", w)).toBe(false);
    }
  });

  it("reads the line manager from the reporting line data", () => {
    const d = { grades: { reportsTo: (id: string) => id === "emp-1"
      ? { manager: { employeeId: "mgr-1" } } : null } };
    expect(lineManagerOf(d as never, "emp-1")).toBe("mgr-1");
    expect(lineManagerOf(d as never, "emp-9")).toBeNull();
  });
});

describe("who can keep a plan and answer it", () => {
  const p = planFor();
  it("lets HR and the plan's own line manager keep it", () => {
    expect(mayManage(p, who("hr-1", "hr"))).toBe(true);
    expect(mayManage(p, who("mgr-1", "manager"))).toBe(true);
    expect(mayManage(p, who("mgr-2", "manager"))).toBe(false);
    expect(mayManage(p, who("gm-1", "gm"))).toBe(false);
  });

  it("lets only the employee acknowledge or reply", () => {
    expect(mayAnswer(p, who("emp-1", "employee"))).toBe(true);
    expect(mayAnswer(p, who("emp-2", "employee"))).toBe(false);
    expect(mayAnswer(p, who("mgr-1", "manager"))).toBe(false);
    expect(mayAnswer(p, who("hr-1", "hr"))).toBe(false);
  });
});

describe("who can sign each step", () => {
  const closed = (openedBy: string, managerId: string | null): PipPlan => {
    const s = reducePip(PIP_INITIAL, { type: "pip-open",
      employeeId: "emp-1", managerId, reason: "r", startOn: "2026-10-01",
      support: [], by: openedBy, role: openedBy === "mgr-1" ? "manager"
        : "hr", at: "2026-10-27" });
    return reducePip(s, { type: "pip-close", planId: 1, outcome: "met",
      note: "n", by: openedBy, role: openedBy === "mgr-1" ? "manager"
        : "hr", at: "2026-10-27" }).perfPlans[0] as PipPlan;
  };

  it("needs an outcome before any step", () => {
    expect(signBlock(planFor(), "manager", who("gm-1", "gm")))
      .toBe("not-closed");
  });

  it("refuses the author of the plan", () => {
    const p = closed("mgr-1", "mgr-1");
    expect(signBlock(p, "manager", who("mgr-1", "manager")))
      .toBe("author");
    expect(signBlock(p, "manager", who("gm-1", "gm"))).toBeNull();
  });

  it("lets only the line manager or the GM sign the manager step", () => {
    const p = closed("hr-1", "mgr-1");
    expect(signBlock(p, "manager", who("mgr-1", "manager"))).toBeNull();
    expect(signBlock(p, "manager", who("mgr-2", "manager")))
      .toBe("not-allowed");
    expect(signBlock(p, "manager", who("hr-2", "hr"))).toBe("not-allowed");
  });

  it("lets only HR or the GM sign the HR step, after the manager", () => {
    const p = closed("hr-1", "mgr-1");
    expect(signBlock(p, "hr", who("hr-2", "hr"))).toBe("order");
    const m = reducePip({ perfPlans: [p], nextPipPlan: 2 }, {
      type: "pip-signoff", planId: 1, step: "manager", by: "gm-1",
      role: "gm", at: "2026-10-27" }).perfPlans[0] as PipPlan;
    expect(signBlock(m, "hr", who("hr-2", "hr"))).toBeNull();
    expect(signBlock(m, "hr", who("hr-1", "hr"))).toBe("author");
    expect(signBlock(m, "hr", who("mgr-1", "manager"))).toBe("not-allowed");
  });

  it("refuses the person who signed the manager step", () => {
    const p = closed("hr-1", "mgr-1");
    const m = reducePip({ perfPlans: [p], nextPipPlan: 2 }, {
      type: "pip-signoff", planId: 1, step: "manager", by: "gm-1",
      role: "gm", at: "2026-10-27" }).perfPlans[0] as PipPlan;
    expect(signBlock(m, "hr", who("gm-1", "gm"))).toBe("same");
  });

  it("refuses a second signature on a step already signed", () => {
    const p = closed("hr-1", "mgr-1");
    const m = reducePip({ perfPlans: [p], nextPipPlan: 2 }, {
      type: "pip-signoff", planId: 1, step: "manager", by: "gm-1",
      role: "gm", at: "2026-10-27" }).perfPlans[0] as PipPlan;
    expect(signBlock(m, "manager", who("mgr-1", "manager")))
      .toBe("again");
  });
});
