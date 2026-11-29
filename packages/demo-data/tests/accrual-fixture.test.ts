import {
  SETTLEMENT_RELEASE_RULE,
  ACCRUAL_RULE_TEMPLATES,
  evaluateRule,
  periodEnd,
  provisionTargets,
  rollProvision,
  settleAgainstProvision,
  type AccrualPerson,
  type Balance,
  type RuleLineOut,
} from "@payroll/engine";
import { describe, expect, it } from "vitest";
import {
  AS_OF,
  buildDemoCompany,
  gratuityProvision,
  tickerLeaveHalves,
  tickerPayoutOf,
} from "../src/index";

/**
 * Slice E on the bank's demo figures: the month-end provision the
 * engine computes for the demo people ties to the gratuity provision
 * report, and the leaver's settlement stays AED 191,702.27 whether or
 * not a provision was held for it.
 */
const c = buildDemoCompany();
const accrual = ACCRUAL_RULE_TEMPLATES.find((r) => r.id ===
  "accrual-provision")!;

const peopleOn = (date: string): AccrualPerson[] => c.employees.map((e) => ({
  ref: e.id, department: e.departmentId, joiningDate: e.joiningDate,
  lastWorkingDate: e.leavingDate, basicMonthly: e.basicMonthly,
  workerClass: e.workerClass, unpaidLeaveDays: 0,
  leaveHalves: tickerLeaveHalves(e, c.leaveRequests, date) }));

const net = (ls: readonly RuleLineOut[]) => {
  const m = new Map<string, bigint>();
  for (const l of ls) {
    m.set(l.accountCode, (m.get(l.accountCode) ?? 0n) + l.debit - l.credit);
  }
  return m;
};

describe("the bank's demo figures through the month-end engine", () => {
  const leaver = c.employees.find((e) => e.cases.includes("leaver"))!;
  const pay = tickerPayoutOf(c, { employeeId: leaver.id,
    lastDay: leaver.leavingDate!, reason: "", enteredBy: "",
    enteredOn: "" })!;

  it("the leaver's settlement is 191,702.27", () => {
    expect(pay.total).toBe(19170227n);
  });

  it("the computed provision ties to the gratuity provision report",
    () => {
      const t = provisionTargets(peopleOn(AS_OF), AS_OF,
        "statutory-entitlement");
      const live = t.people.filter((p) => p.outcome === "paid")
        .reduce((n, p) => n + p.gratuity, 0n);
      expect(live).toBe(gratuityProvision(c).total);
    });

  it("a provision built up to the exit leaves the same settlement",
    () => {
      let open = new Map<string, Balance>();
      let expense = 0n;
      let provision = 0n;
      for (const month of ["2026-06", "2026-07", "2026-08", "2026-09"]) {
        const d = periodEnd(month);
        const t = provisionTargets(peopleOn(d), d, "statutory-entitlement");
        const roll = rollProvision(t, open);
        const r = evaluateRule(accrual, { event: "accrual-run",
          groups: roll.groups });
        if (!r.ok) throw new Error(`${r.code} ${r.detail}`);
        const n = net(r.lines);
        expense += (n.get("5210") ?? 0n) + (n.get("5220") ?? 0n);
        provision -= (n.get("2210") ?? 0n) + (n.get("2220") ?? 0n);
        open = roll.closing;
      }
      const held = open.get(leaver.id)!;
      expect(held.gratuity > 0n).toBe(true);
      const r = settleAgainstProvision(pay.gratuity, pay.leave, held);
      const e = evaluateRule(SETTLEMENT_RELEASE_RULE, {
        event: "final-settlement", groups: [{ department: null,
          headcount: 1, terms: { "settlement.gratuity": pay.gratuity,
            "settlement.leave": pay.leave, "settlement.net": pay.total,
            "provision.gratuity-held": r.gratuityHeld,
            "provision.leave-held": r.leaveHeld,
            "settlement.gratuity-short": r.gratuityShort,
            "settlement.gratuity-over": r.gratuityOver,
            "settlement.leave-short": r.leaveShort,
            "settlement.leave-over": r.leaveOver } }] });
      if (!e.ok) throw new Error(`${e.code} ${e.detail}`);
      const n = net(e.lines);
      expect(-(n.get("2110") ?? 0n)).toBe(19170227n);
      expect(n.get("2210")).toBe(held.gratuity);
      expect(provision >= held.gratuity + held.leave).toBe(true);
      expect(expense > 0n).toBe(true);
    });
});
