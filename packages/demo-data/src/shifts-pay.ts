/**
 * Shifts: the October pay run seen branch by branch. Every figure is a
 * breakdown of the one company run (nothing is recomputed): each
 * payslip belongs to the branch the person is based at, and the rows
 * add up to the company totals; `tieOut` says so line by line. A loan
 * of staff moves cost between branches by days, never pay.
 */
import { addDays, fils, type Fils } from "@payroll/engine";
import { monthDates } from "./calendar";
import { pastMonthSlips } from "./pay";
import { BRANCHES, branchOfLocation, type LoanSeed } from "./shifts-seed";
import type { DemoCompany, DemoPayslip } from "./types";
import { isPaidWorkDay } from "./wpd-templates";
import { SalaryFile } from "./workforce";

const OVERTIME_KINDS = ["overtime", "rest-day", "holiday"];

export interface BranchPay {
  branchId: string;
  headcount: number;
  gross: Fils;
  /** Overtime, rest-day and holiday pay inside the gross. */
  extra: Fils;
  deductions: Fils;
  net: Fils;
  /** Net of the people held out of the salary file. */
  held: Fils;
  heldCount: number;
  /** Net that goes in the salary file. */
  file: Fils;
  employeeIds: string[];
}

const sum = (xs: readonly bigint[]): Fils => fils(xs.reduce((n, x) =>
  n + x, 0n));

const branchOf = (c: DemoCompany, s: DemoPayslip): string =>
  branchOfLocation(c.employees.find((e) => e.id === s.employeeId)!
    .location);

export function branchPay(c: DemoCompany): BranchPay[] {
  return BRANCHES.map((b): BranchPay => {
    const mine = c.payRun.payslips.filter((s) => branchOf(c, s) === b.id);
    const held = mine.filter((s) => !s.sif.included);
    return { branchId: b.id, headcount: mine.length,
      gross: sum(mine.map((s) => s.payslip.gross)),
      extra: sum(mine.flatMap((s) => s.payslip.earnings.filter((l) =>
        OVERTIME_KINDS.includes(l.kind)).map((l) => l.amount))),
      deductions: sum(mine.map((s) => s.payslip.totalDeductions)),
      net: sum(mine.map((s) => s.payslip.net)),
      held: sum(held.map((s) => s.payslip.net)), heldCount: held.length,
      file: sum(mine.filter((s) => s.sif.included).map((s) =>
        s.payslip.net)), employeeIds: mine.map((s) => s.employeeId) };
  });
}

export interface TieOut {
  id: string;
  label: string;
  branches: Fils;
  company: Fils;
  ok: boolean;
}

/** The branch rows against the company figures, one line each. */
export function tieOut(c: DemoCompany): TieOut[] {
  const rows = branchPay(c);
  const t = c.payRun.totals;
  const line = (id: string, label: string, branches: Fils,
    company: Fils): TieOut => ({ id, label, branches, company,
    ok: branches === company });
  return [
    line("net", "Net pay", sum(rows.map((r) => r.net)), t.net),
    line("gross", "Gross pay", sum(rows.map((r) => r.gross)), t.gross),
    line("file", `${SalaryFile()} total`, sum(rows.map((r) => r.file)),
      c.sif.total),
    line("held", "Held out of the file", sum(rows.map((r) => r.held)),
      t.heldNet),
    line("deductions", "Deductions", sum(rows.map((r) => r.deductions)),
      t.deductions),
    line("people", "Payslips", fils(BigInt(rows.reduce((n, r) =>
      n + r.headcount, 0))), fils(BigInt(t.payslips))),
  ];
}

export interface FileRow {
  employeeId: string;
  branchId: string;
  net: Fils;
  inFile: boolean;
  reason: string | null;
}

/** The one salary file, person by person, with the branch it is from. */
export function fileRows(c: DemoCompany): FileRow[] {
  return c.payRun.payslips.map((s) => ({ employeeId: s.employeeId,
    branchId: branchOf(c, s), net: s.payslip.net, inFile: s.sif.included,
    reason: s.sif.included ? null : s.sif.reason }));
}

export interface MonthChange {
  branchId: string;
  netNow: Fils;
  netBefore: Fils;
  change: Fils;
  grossNow: Fils;
  grossBefore: Fils;
}

/** October against September, branch by branch (adds to the company). */
export function monthChange(c: DemoCompany): MonthChange[] {
  const before = pastMonthSlips(c, 9);
  const now = branchPay(c);
  return BRANCHES.map((b) => {
    const prior = before.filter((s) => branchOfLocation(c.employees.find(
      (e) => e.id === s.employeeId)!.location) === b.id);
    const n = now.find((x) => x.branchId === b.id)!;
    const netBefore = sum(prior.map((s) => s.payslip.net));
    return { branchId: b.id, netNow: n.net, netBefore,
      change: fils(n.net - netBefore), grossNow: n.gross,
      grossBefore: sum(prior.map((s) => s.payslip.gross)) };
  });
}

/* ------------------------------ loans ---------------------------- */

export interface Allocation {
  branchId: string;
  home: Fils;
  loanedOut: Fils;
  loanedIn: Fils;
  /** Labour cost of the branch: home, less out, plus in. */
  cost: Fils;
  days: number;
}

/** Working days of a loan inside a month, holidays left out. */
export function loanDays(l: Pick<LoanSeed, "from" | "to">, year: number,
  month: number): number {
  const inMonth = monthDates(year, month);
  return inMonth.filter((d) => d >= l.from && d <= l.to &&
    isPaidWorkDay(d)).length;
}

/**
 * Each branch's labour cost for a month with loans split by days: a
 * person's gross is shared between home and the branch they were lent
 * to by working days. The branch costs add up to the company gross.
 */
export function allocate(c: DemoCompany, loans: readonly LoanSeed[],
  year = 2026, month = 10): Allocation[] {
  const work = monthDates(year, month).filter(isPaidWorkDay).length;
  const out = new Map(BRANCHES.map((b) => [b.id, { home: 0n, out: 0n,
    in: 0n, days: 0 }]));
  for (const s of c.payRun.payslips) {
    const home = out.get(branchOf(c, s))!;
    home.home += s.payslip.gross;
  }
  for (const l of loans) {
    const s = c.payRun.payslips.find((x) => x.employeeId ===
      l.employeeId);
    const days = loanDays(l, year, month);
    if (s === undefined || days === 0) continue;
    const share = s.payslip.gross * BigInt(days) / BigInt(work);
    out.get(l.fromBranch)!.out += share;
    out.get(l.toBranch)!.in += share;
    out.get(l.toBranch)!.days += days;
  }
  return BRANCHES.map((b) => {
    const x = out.get(b.id)!;
    return { branchId: b.id, home: fils(x.home), loanedOut: fils(x.out),
      loanedIn: fils(x.in), cost: fils(x.home - x.out + x.in),
      days: x.days };
  });
}

/** A sample monthly budget: the run, plus two percent, to AED 5,000. */
export function budgetOf(gross: Fils): Fils {
  const step = 500000n;
  const want = gross * 102n / 100n;
  return fils((want + step - 1n) / step * step);
}

/** The month's last day, for a loan's end by default. */
export const monthEndOf = (year: number, month: number): string =>
  addDays(`${String(month === 12 ? year + 1 : year)}-${String(month === 12
    ? 1 : month + 1).padStart(2, "0")}-01`, -1);
