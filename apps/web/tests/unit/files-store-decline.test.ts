import { describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoData } from "../../src/demo/data/adapter";
import { askDeclineWhy, askRows, type AskRow }
  from "../../src/demo/files-state";
import { INITIAL, reduce, type Action, type DemoState }
  from "../../src/demo/state";

/**
 * A request the files store holds (a leave encashment or a time
 * correction) can be declined only with a reason: refused without one,
 * stored trimmed, taken back by undo, and its audit line says a reason
 * was given without the text. The rule is in the store, so every screen
 * that declines one gets it.
 */

const d = buildDemoData();
const REASON = "  Payroll cut-off has passed  ";
const KEPT = "Payroll cut-off has passed";
const REFUSED = ["", "   ", "ab", "x".repeat(201)];
const who = { by: "emp-028", role: "hr" as const, on: "2026-10-27" };
const ENCASH = { employeeId: "emp-016", values: { halves: "2" } };
const CORRECTION = { employeeId: "emp-016", values: { day: "2026-10-05",
  to: "present", in: "08:00", out: "17:00", why: "Badge missed" } };

const asHr = (): DemoState => ({ ...INITIAL, role: "hr" });
/** A request raised by the employee, not yet signed off by anyone. */
function raised(kind: "encash" | "correction"): { s: DemoState; id: string } {
  const body = kind === "encash" ? ENCASH : CORRECTION;
  const s = reduce(asHr(), { type: "files", op: { op: "ask-new", draft: {
    ...who, kind, ...body } } } as Action);
  // The files slice is merged into the demo state: its fields sit at the top.
  return { s, id: `ask-new-${s.nextFile - 1}` };
}

function rowOf(s: DemoState, id: string, kind: AskRow["kind"]): AskRow {
  const row = askRows([], s, kind).find((r) => r.id === id);
  if (row === undefined) throw new Error(`no request ${id}`);
  return row;
}

const decline = (id: string, reason: string, stage: "hr" | "gm" = "hr") =>
  ({ type: "files" as const, op: { op: "ask-decline" as const, id,
    step: { ...who, stage, reason } } });

describe("files store: a request is declined only with a reason", () => {
  for (const kind of ["encash", "correction"] as const) {
    it(`a ${kind} request is refused a decline without a reason`, () => {
      const { s, id } = raised(kind);
      for (const reason of REFUSED) {
        expect(reduce(s, decline(id, reason))).toBe(s);
      }
    });

    it(`a ${kind} request is declined with a reason, kept trimmed`, () => {
      const { s, id } = raised(kind);
      const next = reduce(s, decline(id, REASON));
      const row = rowOf(next, id, kind);
      expect(row.now).toBe("declined");
      expect(askDeclineWhy(row)).toBe(KEPT);
    });

    it(`undo takes a ${kind} decline and its reason off`, () => {
      const { s, id } = raised(kind);
      const declined = reduce(s, decline(id, REASON));
      const undone = reduce(declined, { type: "files",
        op: { op: "ask-unstep", id } });
      const row = rowOf(undone, id, kind);
      expect(row.now).toBe("waiting-hr");
      expect(askDeclineWhy(row)).toBeNull();
    });
  }

  it("a sign-off carries no reason and is not a decline", () => {
    const { s, id } = raised("encash");
    const next = reduce(s, { type: "files", op: { op: "ask-step", id,
      step: { ...who, stage: "hr", verdict: "signed-off" } } });
    const row = rowOf(next, id, "encash");
    expect(row.now).toBe("waiting-gm");
    expect(askDeclineWhy(row)).toBeNull();
    expect(row.steps[0]?.reason).toBeNull();
  });

  it("the audit line says a reason was given, not what it said", () => {
    const { s, id } = raised("correction");
    const line = auditFor({ type: "files", op: { op: "ask-decline", id,
      step: { ...who, stage: "gm", reason: KEPT } } }, s, d)?.summary ?? "";
    expect(line).toContain("A reason was given.");
    expect(line).not.toContain(KEPT);
  });
});
