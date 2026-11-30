import {
  calculateGratuity,
  fils,
  GRATUITY_PACKS,
} from "@payroll/engine";
import { describe, expect, it } from "vitest";
import {
  AS_OF,
  buildDemoCompany,
  tickerCashFlow,
  tickerDaily,
  tickerEvents,
  tickerFigureStatus,
  gratuityProvision,
  tickerGratuityOn,
  tickerOn,
  TICKER_PLANNED_LEAVERS,
  tickerPayoutOf,
  tickerSourceStatuses,
  tickerTotalsOn,
} from "../src/index";

const c = buildDemoCompany();

describe("liability ticker ties to the engine", () => {
  it("statutory total equals the gratuity provision report", () => {
    const day = tickerOn(c, AS_OF, "statutory-entitlement");
    expect(day.entitlementTotal).toBe(gratuityProvision(c).total);
    expect(day.gratuityTotal).toBe(gratuityProvision(c).total);
  });

  it("each person's figure is calculateGratuity for that day", () => {
    for (const d of ["2026-10-27", "2026-11-30", "2027-03-15"]) {
      for (const r of tickerOn(c, d, "statutory-entitlement").rows) {
        const e = c.employees.find((x) => x.id === r.employeeId)!;
        if (e.workerClass !== "expat-full-time") continue;
        const g = calculateGratuity({ joiningDate: e.joiningDate,
          lastWorkingDate: d, unpaidLeaveDays: 0,
          lastBasicMonthly: e.basicMonthly, workerClass: e.workerClass },
        GRATUITY_PACKS).value;
        expect(r.gratuity.entitlement)
          .toBe(g.outcome === "paid" ? g.amount : null);
      }
    }
  });

  it("nationals show the engine's reason, never zero", () => {
    const row = tickerOn(c, AS_OF, null).rows
      .find((r) => r.employeeId === "emp-001")!;
    expect(row.gratuity.outcome).toBe("not-applicable");
    expect(row.gratuity.entitlement).toBeNull();
    expect(row.gratuity.reason).toMatch(/UAE nationals/);
  });

  it("unused leave equals the leave screen's balance plus pending", () => {
    const day = tickerOn(c, AS_OF, null);
    for (const r of day.rows) {
      const b = c.leaveBalances.find((x) => x.employeeId === r.employeeId);
      if (b === undefined || b.availableHalves === null) continue;
      expect(r.leaveHalves)
        .toBe(Math.max(0, b.availableHalves + b.pendingHalves));
    }
  });

  it("the leaver's payout is the October settlement, 191,702.27", () => {
    const e = c.employees.find((x) => x.cases.includes("leaver"))!;
    const p = tickerPayoutOf(c, { employeeId: e.id, lastDay: e.leavingDate!,
      reason: "", enteredBy: "", enteredOn: "" })!;
    expect(p.total).toBe(fils(19170227n));
  });

  it("a method is required: none gives the entitlement only", () => {
    const none = tickerOn(c, AS_OF, null);
    expect(none.method).toBeNull();
    expect(none.gratuityTotal).toBe(none.entitlementTotal);
  });

  it("accrue-from-joining builds up before the first year", () => {
    const e = c.employees.find((x) => x.id === "emp-007")!;
    const early = tickerOn(c, "2026-06-01", "accrue-from-joining")
      .rows.find((r) => r.employeeId === e.id)!;
    const later = tickerOn(c, "2026-09-01", "accrue-from-joining")
      .rows.find((r) => r.employeeId === e.id)!;
    expect(early.gratuity.outcome).toBe("not-eligible");
    expect(later.gratuityCharge! > early.gratuityCharge!).toBe(true);
    expect(later.gratuity.entitlement).toBeNull();
  });

  it("actuarial-supplied keeps the computed figure and the gap", () => {
    const sup = fils(123456789n);
    const day = tickerOn(c, AS_OF, "actuarial-supplied", sup);
    expect(day.gratuityTotal).toBe(sup);
    expect(day.actuarial!.difference)
      .toBe(fils(sup - day.entitlementTotal));
  });

  it("the series runs to month end and never falls without a leaver", () => {
    const s = tickerDaily(c, AS_OF, "statutory-entitlement", null, []);
    expect(s[0]!.date).toBe(AS_OF);
    expect(s.at(-1)!.date).toBe("2026-10-31");
    for (let i = 1; i < s.length; i++) {
      expect(s[i]!.total >= s[i - 1]!.total).toBe(true);
    }
  });

  it("a planned leaver leaves the ticker and enters the cash flow", () => {
    const flow = tickerCashFlow(c, AS_OF, "statutory-entitlement", null,
      TICKER_PLANNED_LEAVERS, 12);
    expect(flow).toHaveLength(12);
    const paid = flow.flatMap((m) => m.payouts);
    expect(paid.map((p) => p.employeeId).sort())
      .toEqual(["emp-012", "emp-017", "emp-020"]);
    for (const p of paid) {
      expect(p.dueOn > p.lastDay).toBe(true);
      expect(p.total).toBe(fils(p.gratuity + p.leave));
    }
    const after = tickerTotalsOn(c, "2027-01-20", "statutory-entitlement", null,
      TICKER_PLANNED_LEAVERS);
    const kept = tickerTotalsOn(c, "2027-01-20", "statutory-entitlement", null,
      []);
    expect(after.total < kept.total).toBe(true);
  });

  it("dated events come from data", () => {
    const ev = tickerEvents(c, AS_OF, "2027-10-31", TICKER_PLANNED_LEAVERS);
    expect(ev.some((x) => x.kind === "first-year" &&
      x.employeeId === "emp-018" && x.date === "2026-12-05")).toBe(true);
    expect(ev.some((x) => x.kind === "probation-end" &&
      x.employeeId === "emp-009")).toBe(true);
    expect(ev.filter((x) => x.kind === "leaver")).toHaveLength(3);
  });

  it("source status is read from the pack", () => {
    // The day rate is our working rule now (convention), the weakest.
    expect(tickerFigureStatus("gratuity")).toBe("convention");
    expect(tickerFigureStatus("leave")).toBe("convention");
    expect(tickerSourceStatuses().find((s) => s.key === "leavePayDivisor")!
      .status).toBe("convention");
  });

  it("tickerGratuityOn flags a GCC national without aborting", () => {
    const e = { ...c.employees[1]!, workerClass: "gcc-national" as const };
    expect(tickerGratuityOn(e, AS_OF).outcome).toBe("unsupported");
  });

  it("does not move the pay run", () => {
    expect(c.payRun.totals.net).toBe(fils(93373094n));
    expect(c.payRun.totals.gross).toBe(fils(93868094n));
  });
});
