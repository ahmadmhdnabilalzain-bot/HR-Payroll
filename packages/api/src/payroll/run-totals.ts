import type { Payslip } from "@payroll/contract";
import { fils, parseAed, type Fils } from "@payroll/engine";
import type { ComputedPayslip } from "./compute";
import type { RunSnapshot } from "./run-types";

/**
 * Pure: a computed run's totals, and the amounts approval takes off the
 * deductions. No database, clock or randomness.
 */
export interface RunTotals {
  gross: Fils;
  /** Salary net: gross less deductions, outside reimbursements. */
  net: Fils;
  totalDeductions: Fils;
  heldCount: number;
  heldNet: Fils;
  /** What the payment file pays: net less what is held out. */
  fileNet: Fils;
}

const sum = (ps: ComputedPayslip[], f: (p: ComputedPayslip) => bigint):
  Fils => fils(ps.reduce((n, p) => n + f(p), 0n));

export function runTotals(ps: ComputedPayslip[]): RunTotals {
  const held = ps.filter((p) => p.held !== null);
  const net = sum(ps, (p) => p.salaryNet);
  const heldNet = sum(held, (p) => p.salaryNet);
  return { gross: sum(ps, (p) => p.gross), net,
    totalDeductions: sum(ps, (p) => p.totalDeductions),
    heldCount: held.length, heldNet, fileNet: fils(net - heldNet) };
}

/**
 * The lines every payslip of the run lists as not computed, once each,
 * in a fixed order (the run's own list).
 */
export function runNotComputed(ps: ComputedPayslip[]): string[] {
  const all = new Set(ps.flatMap((p) => p.notComputed));
  return [...all].sort();
}

/**
 * Employees whose stored payslip no longer equals what the snapshot
 * computes now (gross or salary net): the code changed since the draft
 * was made. Empty when the run still reproduces. A missing or extra
 * payslip counts as a difference.
 */
export function driftOf(stored: readonly Payslip[],
  again: readonly ComputedPayslip[]): string[] {
  const now = new Map(again.map((p) => [p.employeeId, p]));
  const bad = new Set<string>();
  for (const s of stored) {
    const p = now.get(s.employeeId);
    if (p === undefined || parseAed(s.gross) !== p.gross ||
      parseAed(s.salaryNet) !== p.salaryNet) bad.add(s.employeeId);
  }
  for (const id of now.keys()) {
    if (!stored.some((s) => s.employeeId === id)) bad.add(id);
  }
  return [...bad].sort();
}

/** One amount to record against a deduction or loan when a run is approved. */
export interface Take { deductionId: string; taken: Fils }

/**
 * What an approved run took from each deduction and loan: the engine's
 * deduction lines, matched to the stored record by its reference. A
 * line that matches nothing (the pension's own) is not a take.
 */
export function takesOf(s: RunSnapshot, ps: ComputedPayslip[]): Take[] {
  const out: Take[] = [];
  for (const p of ps) {
    const e = s.employees.find((x) => x.employeeId === p.employeeId);
    const x = e?.inputs;
    if (x === undefined) continue;
    const ids = new Map([...x.deductions, ...x.loans]
      .map((d) => [d.ref, d.id]));
    for (const d of p.deductions) {
      const id = ids.get(d.ref);
      if (id !== undefined && d.amount > 0n) {
        out.push({ deductionId: id, taken: d.amount });
      }
    }
  }
  return out;
}
