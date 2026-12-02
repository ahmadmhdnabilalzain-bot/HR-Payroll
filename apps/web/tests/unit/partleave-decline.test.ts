import { describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoData } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type DemoState } from "../../src/demo/state";
import type { PartRequest } from "../../src/partleave/state";

/** Part-day leave: a manager or HR declines only with a reason. */
const d = buildDemoData();
const TODAY = d.people.asOf;
const GOOD = "Team cover is needed that day.";
const ROW: PartRequest = { id: "PL-0001", employeeId: "emp-010",
  date: "2026-12-14", kind: "half-am", from: null, to: null,
  leaveType: "annual", reason: "Dentist", minutes: 240, standard: 480,
  status: "raised", raised: { by: "emp-010", on: "2026-12-01" },
  signedOff: null, booked: null, declined: null, withdrawn: null };
const start: DemoState = { ...INITIAL, role: "manager",
  partRequests: [ROW] };
const decline = (reason: string) => ({ type: "pl-decline" as const,
  id: "PL-0001", by: "emp-016", on: TODAY, reason });

describe("part-day leave decline reason", () => {
  it("refuses a decline without a valid reason", () => {
    for (const reason of ["", "ab", "   "]) {
      expect(reduce(start, decline(reason))).toBe(start);
    }
  });

  it("stores a decline with its reason, trimmed", () => {
    const s = reduce(start, decline(`  ${GOOD}  `));
    expect(s.partRequests[0]).toMatchObject({ status: "declined",
      declined: { by: "emp-016", stage: "raised", reason: GOOD } });
  });

  it("the audit line says a reason was given, not what it said", () => {
    const entry = auditFor(decline(GOOD), start, d);
    expect(entry?.action).toBe("time.partleave-declined");
    expect(entry?.summary).toContain("A reason was given.");
    expect(entry?.summary).not.toContain(GOOD);
  });
});
