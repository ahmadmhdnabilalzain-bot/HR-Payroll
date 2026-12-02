import { describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoData } from "../../src/demo/data/adapter";
import {
  INITIAL,
  reduce,
  type Action,
  type DemoState,
} from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";

/** Leave salary advance: HR declines only with a reason; the person who
 * declined may take it back. */
const d = buildDemoData();
const EMP = personFor(d, "employee");
const HR = personFor(d, "hr");
const ON = "2026-10-27T10:00:00+04:00";
const GOOD = "Too close to the run.";
const send = { type: "la-send", input: { employeeId: EMP,
  from: "2026-12-20", to: "2027-01-05", amount: 500_000, months: 2,
  reason: "Family trip" }, basic: 1_000_000, openLoan: false,
  nextRun: "2026-11", by: EMP, on: ON } as Action;
const sent = reduce({ ...INITIAL, role: "employee", meId: null,
  seatGrants: [] }, send);
const start: DemoState = { ...sent, role: "hr", meId: null,
  seatGrants: [] };
const decline = (reason: string): Action => ({ type: "la-decline",
  id: "LA-0001", by: HR, on: ON, reason });

describe("leave salary advance decline reason", () => {
  it("refuses a decline without a valid reason", () => {
    for (const reason of ["", "ab", "   "]) {
      expect(reduce(start, decline(reason))).toBe(start);
    }
  });

  it("stores a decline with its reason, trimmed; undo clears it", () => {
    const s = reduce(start, decline(`  ${GOOD}  `));
    expect(s.leaveAdv.items[0]?.declined).toMatchObject({ by: HR,
      reason: GOOD });
    const undone = reduce(s, { type: "la-undo", id: "LA-0001", by: HR });
    expect(undone.leaveAdv.items[0]?.declined).toBeNull();
  });

  it("the audit line says a reason was given, not what it said", () => {
    const entry = auditFor(decline(GOOD), start, d);
    expect(entry?.action).toBe("pay.leave-advance-declined");
    expect(entry?.summary).toContain("with a reason");
    expect(entry?.summary).not.toContain(GOOD);
  });
});
