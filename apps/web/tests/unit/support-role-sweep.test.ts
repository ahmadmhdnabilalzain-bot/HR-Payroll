import { describe, expect, it } from "vitest";
import { isPrivileged, isSupportSeat } from "../../src/support/privileged";
import { amountsHidden } from "../../src/ui/mask";
import { seesAmounts } from "../../src/docread/access";
import { mayReadDiffs } from "../../src/auditdiff/model";
import { deskAccess, mayView as deskMayView, mayWork }
  from "../../src/helpdesk/access";
import { mayView as salesMayView } from "../../src/sales/access";

/**
 * Allow-list sweep (support finding B, follow-up): a support seat is
 * least-privileged at every guard a support seat could reach. Each row
 * drives a support seat (base role employee, supportId set) through one
 * guard and expects refusal, or masked money.
 */

const SUPPORT = { role: "employee" as const, supportId: "sup-1" };
const SEAT = { role: "employee" as const, grants: [] as const,
  readOnly: false };

describe("a support seat at every role guard", () => {
  it("is refused by the privilege helper for every role", () => {
    for (const role of ["hr", "gm", "it", "manager", "employee"] as const) {
      expect(isSupportSeat({ supportId: "sup-1" })).toBe(true);
      expect(isPrivileged({ role, supportId: "sup-1" }, [role])).toBe(false);
    }
    expect(isPrivileged({ role: "hr" }, ["hr"])).toBe(true);
  });

  // Every row is a guard a support seat could reach: each must refuse.
  const rows: [string, boolean][] = [
    ["audit diffs (HR, GM only)", mayReadDiffs(SUPPORT.role, false,
      SUPPORT.supportId)],
    ["audit diffs with the HR role", mayReadDiffs("hr", false, "sup-1")],
    ["docread figures shown", seesAmounts({ ...SUPPORT, hideAmounts: false })],
    ["helpdesk may view", deskMayView(deskAccess(SEAT))],
    ["helpdesk may work", mayWork(deskAccess(SEAT))],
    ["sales pages", salesMayView(SEAT)],
  ];
  it.each(rows)("%s is refused", (_label, allowed) => {
    expect(allowed).toBe(false);
  });

  it("masks money whatever the Hide amounts switch says", () => {
    expect(amountsHidden({ ...SUPPORT, hideAmounts: false })).toBe(true);
    expect(amountsHidden({ ...SUPPORT, hideAmounts: true })).toBe(true);
    expect(seesAmounts({ ...SUPPORT, hideAmounts: false })).toBe(false);
  });
});
