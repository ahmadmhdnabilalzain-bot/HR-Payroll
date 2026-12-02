import { describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoData } from "../../src/demo/data/adapter";
import {
  INITIAL,
  reduce,
  type Action,
  type DemoState,
} from "../../src/demo/state";
import { COMPOFF_INITIAL } from "../../src/compoff/state";

/** Comp-off: a decline needs a reason; its own undo rules still hold. */
const d = buildDemoData();
const HR = "emp-001";
const GOOD = "Month end close is under way.";
const WAITING = { id: "CO-0001", employeeId: "emp-010", date: "2026-12-14",
  halves: 2, reason: "Month end", by: "emp-010", on: "2026-12-01",
  approverId: "emp-011", decision: null, withdrawn: null };
const start: DemoState = { ...INITIAL, role: "hr", compOff: {
  ...COMPOFF_INITIAL.compOff, requests: [WAITING] } };
const decline = (reason: string): Action => ({ type: "co-decline",
  id: "CO-0001", by: HR, on: "2026-12-02", reason });

describe("comp-off decline reason", () => {
  it("refuses a decline without a valid reason", () => {
    for (const reason of ["", "ab", "   "]) {
      expect(reduce(start, decline(reason))).toBe(start);
    }
  });

  it("stores a decline with its reason, trimmed", () => {
    const s = reduce(start, decline(`  ${GOOD}  `));
    expect(s.compOff.requests[0]?.decision).toMatchObject({
      verdict: "declined", by: HR, reason: GOOD });
  });

  it("only the one who declined may take it back", () => {
    const s = reduce(start, decline(GOOD));
    const other = reduce(s, { type: "co-undo", id: "CO-0001",
      by: "emp-002" });
    expect(other.compOff.requests[0]?.decision).not.toBeNull();
    const undone = reduce(s, { type: "co-undo", id: "CO-0001", by: HR });
    expect(undone.compOff.requests[0]?.decision).toBeNull();
  });

  it("the audit line says a reason was given, not what it said", () => {
    const entry = auditFor(decline(GOOD), start, d);
    expect(entry?.action).toBe("time.comp-off-declined");
    expect(entry?.summary).toContain("with a reason");
    expect(entry?.summary).not.toContain(GOOD);
  });
});
