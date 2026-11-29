import { fils } from "@payroll/engine";
import { describe, expect, it } from "vitest";
import { buildDemoData } from "../../src/demo/data/adapter";
import { diffsFor, maskIban, mayReadDiffs } from "../../src/auditdiff/model";
import { INITIAL, type DemoState } from "../../src/demo/state";

const data = buildDemoData();
const base = (s: Partial<DemoState>): DemoState => ({ ...INITIAL, ...s });
const input = (state: DemoState) => ({ data, state,
  baseMasked: () => null, whenAdded: (i: number) => `t${i}` });

describe("audit diff", () => {
  it("masks an IBAN to its last four and never holds the rest", () => {
    expect(maskIban("AE07 0331 2345 6789 0123 456")).toMatch(/\*+3456$/);
    expect(maskIban("AE070331234567890123456")).not.toContain("0331");
  });

  it("an IBAN save is Saved by, with the actor and time from the trail", () => {
    const state = base({ ibans: { "emp-011": "AE070331234567890123456" },
      auditAdded: [{ action: "pay.iban-saved", area: "pay",
        actorId: "emp-028", on: "2026-10-27",
        subject: { kind: "employee", id: "emp-011", label: "x" },
        summary: "s" }] });
    const [d] = diffsFor(input(state));
    expect(d!.byWord).toBe("Saved by");
    expect(d!.by).toBe("emp-028");
    expect(d!.at).toBe("t0");
    expect(d!.old).toEqual({ text: "None on file" });
  });

  it("a sign-off is Signed off by, with from and to", () => {
    const state = base({ planBatches: [{ id: "plan-batch-1", by: "emp-001",
      role: "gm", on: "2026-10-27", items: [{ employeeId: "emp-005",
        name: "n", departmentId: "d", departmentText: "D", steps: 1,
        from: fils(1000000n), to: fils(1050000n), effective: "1 Jan" }] }],
    auditAdded: [{ action: "pay.plan-signed-off", area: "pay",
      actorId: "emp-001", on: "2026-10-27",
      subject: { kind: "plan", id: "pay-plan", label: "p" }, summary: "s" }] });
    const [d] = diffsFor(input(state));
    expect(d!.byWord).toBe("Signed off by");
    expect(d!.old).toEqual({ fils: 1000000n });
    expect(d!.now).toEqual({ fils: 1050000n });
    expect(d!.at).toBe("t0");
  });

  it("no time when an undo made the counts differ; nothing invented", () => {
    const state = base({ planBatches: [{ id: "b", by: "emp-001", role: "gm",
      on: "2026-10-27", items: [] }], auditAdded: [] });
    expect(diffsFor(input(state))).toEqual([]);
  });

  it("is gated: not IT, not the board, not staff", () => {
    expect(mayReadDiffs("hr", false)).toBe(true);
    expect(mayReadDiffs("gm", false)).toBe(true);
    expect(mayReadDiffs("it", false)).toBe(false);
    expect(mayReadDiffs("hr", true)).toBe(false);
    expect(mayReadDiffs("employee", false)).toBe(false);
  });
});
