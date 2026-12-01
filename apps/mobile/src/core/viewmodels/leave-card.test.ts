import { describe, expect, it } from "vitest";
import type { LeaveBalanceView } from "../views";
import { leaveCard } from "./leave-card";

const bal = (over: Partial<LeaveBalanceView>): LeaveBalanceView => ({
  typeId: "annual", label: { en: "Annual", ar: "سنوية" },
  availableDays: 0, pendingDays: 0, takenDays: 0, ...over,
});

describe("leaveCard share", () => {
  it("is available over the whole of the balance", () => {
    const c = leaveCard([bal({ availableDays: 10, pendingDays: 2,
      takenDays: 8 })]);
    expect(c.rows[0]?.share).toBe(0.5);
    expect(c.rows[0]?.pendingDays).toBe(2);
    expect(c.rows[0]?.takenDays).toBe(8);
  });
  it("is zero when there is no balance at all", () => {
    expect(leaveCard([bal({})]).rows[0]?.share).toBe(0);
  });
});
