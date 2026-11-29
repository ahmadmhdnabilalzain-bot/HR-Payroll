import { BUILTIN_RULES, evaluateRule, fils } from "@payroll/engine";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { inputOf } from "../src/ledger/outbox";
import { payRunPayload } from "../src/ledger/payroll-events";
import { computePayRun } from "../src/payroll/compute";
import { runTotals } from "../src/payroll/run-totals";
import { toWirePayslip } from "../src/payroll/payslips";
import type { RunSnapshot } from "../src/payroll/run-types";
import { EMPTY_INPUTS } from "../src/payroll/run-types";
import { demoSnapshot } from "./helpers/demo-run";

/**
 * The pay-run journal on a computed run (LEDGER 24bg, spec section 11).
 * `ledger/payroll-events.ts` reads each payslip's deductions and held
 * flag, so a run with a deduction or a held payee posts a balanced
 * journal: gross debited, file net to 2110, held net to 2115, each
 * deduction to its own account.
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

  it("a held payee balances and is credited to 2115, not 2110", () => {
    const { ev } = journal(snap(person({ bank: null })));
    expect(ev.ok).toBe(true);
    if (ev.ok) {
      expect(credit(ev.lines, "2115")).toBe(500000n);
      expect(credit(ev.lines, "2110")).toBe(0n);
    }
  });

  it("a run with a deduction balances: it credits other deductions " +
    "payable", () => {
    const e = person({ inputs: { ...EMPTY_INPUTS, deductions: [{
      id: "d1", ref: "D-1", kind: "court-debt" as const,
      amount: fils(10000n), consentOnFile: true }] } });
    const { out, ev } = journal(snap(e));
    expect(out.payslips[0]!.totalDeductions).toBe(10000n);
    expect(ev.ok).toBe(true);
    if (ev.ok) {
      expect(credit(ev.lines, "2150")).toBe(10000n);
      expect(credit(ev.lines, "2110")).toBe(490000n);
    }
  });

  it("a loan instalment credits staff loans (1110)", () => {
    const e = person({ inputs: { ...EMPTY_INPUTS, loans: [{ id: "l1",
      ref: "LN-1", instalment: fils(20000n), balance: fils(100000n),
      consentOnFile: true }] } });
    const { ev } = journal(snap(e));
    expect(ev.ok).toBe(true);
    if (ev.ok) expect(credit(ev.lines, "1110")).toBe(20000n);
  });

  it("the golden run balances: file, held and the loan instalment",
    () => {
      const { out, ev } = journal(demoSnapshot());
      expect(ev.ok).toBe(true);
      if (!ev.ok) return;
      const t = runTotals(out.payslips);
      expect(t.gross).toBe(93868094n);
      expect(t.net).toBe(93373094n);
      expect(t.heldNet).toBe(2530000n);
      expect(credit(ev.lines, "2115")).toBe(2530000n);
      expect(credit(ev.lines, "2110")).toBe(93373094n - 2530000n);
      expect(credit(ev.lines, "1110")).toBe(495000n);
      expect(ev.total).toBe(93868094n);
    });
});

const credit = (lines: { accountCode: string; credit: bigint }[],
  code: string): bigint => lines.filter((l) => l.accountCode === code)
  .reduce((n, l) => n + l.credit, 0n);

const KINDS = ["overpayment", "violation", "damage", "court-debt",
  "scheme"] as const;
const money = (max: bigint, min = 0n) =>
  fc.bigInt({ min, max }).map((v) => fils(v));
const slip = fc.record({
  basic: money(5_000_000n, 1n), housing: money(2_000_000n),
  national: fc.boolean(), bank: fc.boolean(),
  loan: fc.option(money(1_500_000n, 1n), { nil: null }),
  deductions: fc.array(fc.record({ kind: fc.constantFrom(...KINDS),
    amount: money(2_000_000n, 1n) }), { maxLength: 3 }),
});
type Slip = { basic: bigint; housing: bigint; national: boolean;
  bank: boolean; loan: bigint | null;
  deductions: { kind: (typeof KINDS)[number]; amount: bigint }[] };
const runOf = (ps: Slip[])
  : RunSnapshot => ({ period: { year: 2026, month: 10 },
  employees: ps.map((p, n) => ({ ...person({
    employeeId: `00000000-0000-4000-8000-${String(n + 1)
      .padStart(12, "0")}`,
    workerClass: p.national ? "uae-national" : "expat-full-time",
    bank: p.bank ? { routingCode: "803320101",
      iban: "AE070331234567890123456" } : null,
    components: [
      { code: "basic", label: "B", amount: fils(p.basic),
        sifBucket: "fixed" as const },
      { code: "housing", label: "H", amount: fils(p.housing),
        sifBucket: "housing" as const }],
    inputs: { ...EMPTY_INPUTS,
      loans: p.loan === null ? [] : [{ id: "l1", ref: "LN-1",
        instalment: fils(p.loan), balance: fils(p.loan * 10n),
        consentOnFile: true }],
      deductions: p.deductions.map((d, i) => ({ id: `d${i}`,
        ref: `D-${i}`, kind: d.kind, amount: fils(d.amount),
        consentOnFile: true })) } }) })),
  entries: [], reimbursements: [], timeInputs: "timesheets" });

describe("the pay-run journal properties (fixed seed)", () => {
  it("any run: debits equal credits; held leaves the file credit; " +
    "deductions are credited", () => {
    fc.assert(fc.property(fc.array(slip, { minLength: 1, maxLength: 9 }),
      (ps) => {
        const { out, ev } = journal(runOf(ps));
        expect(ev.ok).toBe(true);
        if (!ev.ok) return;
        const t = runTotals(out.payslips);
        const debit = ev.lines.reduce((n, l) => n + l.debit, 0n);
        const cred = ev.lines.reduce((n, l) => n + l.credit, 0n);
        expect(debit).toBe(cred);
        expect(debit).toBe(t.gross);
        expect(credit(ev.lines, "2115")).toBe(t.heldNet);
        expect(credit(ev.lines, "2110")).toBe(t.net - t.heldNet);
        const ded = out.payslips.reduce((n, p) =>
          n + p.totalDeductions, 0n);
        const deds = ["1110", "1130", "2140", "2150"].reduce((n, c) =>
          n + credit(ev.lines, c), 0n);
        expect(deds).toBe(ded);
      }), { numRuns: 120, seed: 20261129 });
  });
});
