import { fils, type Fils } from "@payroll/engine";
import type { ReconResult, StatementLine } from "../demo/data/recon-types";

/**
 * How the reconciliation's headline ties out, as plain sums (pure, no
 * clock): Payroll expected less what the bank shows is the difference;
 * the difference is the settled exceptions, the open ones and the
 * rounding on matched lines; the open ones are the unexplained
 * difference. The statement's lines are the matched ones and the ones
 * in an exception. A test holds every sum to the figure on screen.
 */
export interface StatementTie {
  expected: Fils;
  bank: Fils;
  difference: Fils;
  settled: Fils;
  settledCount: number;
  open: Fils;
  openCount: number;
  rounding: Fils;
  unexplained: Fils;
  lines: number;
  matchedLines: number;
  exceptionLines: number;
  /** What the bank paid on the matched lines (the file debit left out,
   * its credits counted one by one). */
  matchedBank: Fils;
  /** What the bank shows on the lines in an exception. */
  exceptionBank: Fils;
}

/** A line's own effect: a confirmation counts as paid. */
const paid = (l: StatementLine): bigint => l.memo || l.direction === "debit"
  ? l.amount : -l.amount;

export function statementTie(r: ReconResult): StatementTie {
  const sum = (xs: readonly { difference: Fils }[]): bigint =>
    xs.reduce((n, e) => n + e.difference, 0n);
  const settled = r.exceptions.filter((e) => e.resolution !== null);
  const open = r.exceptions.filter((e) => e.resolution === null);
  const matched = r.rows.filter((x) => x.klass === "matched" &&
    !x.control && x.line !== null);
  const rounding = sum(matched);
  const matchedBank = matched.reduce((n, x) => n + paid(x.line!), 0n);
  return { expected: r.totals.expected, bank: r.totals.bank,
    difference: r.totals.difference,
    settled: fils(sum(settled)), settledCount: settled.length,
    open: fils(sum(open)), openCount: open.length,
    rounding: fils(rounding), unexplained: r.totals.unexplained,
    lines: r.counts.lines, matchedLines: r.counts.matched,
    exceptionLines: r.exceptions.reduce((n, e) => n + e.lineIds.length, 0),
    matchedBank: fils(matchedBank),
    exceptionBank: fils(r.totals.bank - matchedBank) };
}
