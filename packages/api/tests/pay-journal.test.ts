import { BUILTIN_RULES, evaluateRule, fils } from "@payroll/engine";
import { describe, expect, it } from "vitest";
import { inputOf } from "../src/ledger/outbox";
import { payRunPayload } from "../src/ledger/payroll-events";
import { computePayRun } from "../src/payroll/compute";
import { toWirePayslip } from "../src/payroll/payslips";
import type { RunSnapshot } from "../src/payroll/run-types";
import { EMPTY_INPUTS } from "../src/payroll/run-types";
import { demoSnapshot } from "./helpers/demo-run";

/**
 * What the finance side does today with a computed run (LEDGER 24av,
 * spec section 11). `ledger/payroll-events.ts` is finance code and is
 * not changed here; these tests state what it does with the new
 * payslip fields, so the condition on go-live is a fact, not a guess.
 */
const rule = BUILTIN_RULES.find((r) => r.id === "pay-run")!;

function journal(s: RunSnapshot) {
  const out = computePayRun(s);
  expect(out.problems).toEqual([]);
  const slips = out.payslips.map((p) => toWirePayslip(p.employeeId,
    "run", p));
  const payload = payRunPayload(slips, new Map());
  return { out, ev: evaluateRule(rule, inputOf("pay-run", payload)) };
}

const person = (over: Record<string, unknown> = {}) => ({
  employeeId: "00000000-0000-4000-8000-0000000000e1", name: "A",
  joiningDate: "2019-01-01", lastWorkingDate: null,
  workerClass: "expat-full-time" as const, salaryVersion: 1,
  unpaidLeaveDays: 0, labourPersonId: "00000000000001",
  bank: { routingCode: "803320101", iban: "AE070331234567890123456" },
  components: [{ code: "basic", label: "B", amount: fils(500000n),
    sifBucket: "fixed" as const }],
  inputs: { ...EMPTY_INPUTS }, ...over });

const snap = (e: ReturnType<typeof person>): RunSnapshot => ({
  period: { year: 2026, month: 10 }, employees: [e], entries: [],
  reimbursements: [], timeInputs: "timesheets" });

describe("the pay-run journal on a computed run", () => {
  it("a run with no deduction and no held payee balances", () => {
    const { ev } = journal(snap(person()));
    expect(ev.ok).toBe(true);
  });

  it("a held payee still balances (credited to 2110, not 2115)", () => {
    const { ev } = journal(snap(person({ bank: null })));
    expect(ev.ok).toBe(true);
    if (ev.ok) {
      expect(ev.lines.some((l) => l.accountCode === "2115")).toBe(false);
    }
  });

  it("a run with a deduction does NOT balance: finance must read it",
    () => {
      const e = person({ inputs: { ...EMPTY_INPUTS, deductions: [{
        id: "d1", ref: "D-1", kind: "damage" as const,
        amount: fils(10000n), consentOnFile: true }] } });
      const { out, ev } = journal(snap(e));
      expect(out.payslips[0]!.totalDeductions > 0n).toBe(true);
      // Debits are the gross; credits are the net: the gap is the
      // deduction, which has no term in the finance adapter.
      expect(ev.ok).toBe(false);
    });

  it("the golden run's journal, as finance builds it today", () => {
    const { ev } = journal(demoSnapshot());
    // The golden run holds one payee and takes a loan instalment.
    expect(ev.ok).toBe(false);
  });
});
