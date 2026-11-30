import type { Payslip } from "@payroll/contract";
import { parseAed } from "@payroll/engine";
import { accountOf } from "./payee-account";
import { inputsOf } from "./run-input";
import type { SnapshotEmployee, SnapshotInputs } from "./run-types";

/**
 * Pure: what a leaver is owed once the loan balance and the deductions
 * the month's caps left over are taken off the settlement (LEDGER 24ap,
 * 24av). Expense claims are already paid with the run, outside gross
 * (`applyReimbursements`), so they are not added again here. The
 * settlement total itself is the engine's and is never changed.
 */
export interface LeaverNet {
  total: bigint;
  /** Loan balances left after this month's instalments. */
  loanOwed: bigint;
  /** Other deductions left after this month's takes. */
  deductionsOwed: bigint;
  net: bigint;
  /** Owed beyond the settlement: not recovered here. */
  unrecovered: bigint;
}

const left = (a: bigint, b: bigint): bigint => a > b ? a - b : 0n;

/** What the payslip took against each deduction or loan reference. */
export function takenByRef(p: Pick<Payslip, "deductions">)
  : Map<string, bigint> {
  const m = new Map<string, bigint>();
  for (const d of p.deductions ?? []) {
    m.set(d.ref, (m.get(d.ref) ?? 0n) + parseAed(d.amount));
  }
  return m;
}

export function leaverNet(total: bigint, i: SnapshotInputs,
  taken: ReadonlyMap<string, bigint>): LeaverNet {
  let loanOwed = 0n;
  for (const l of i.loans) {
    loanOwed += left(BigInt(l.balance), taken.get(l.ref) ?? 0n);
  }
  let deductionsOwed = 0n;
  for (const d of i.deductions) {
    deductionsOwed += left(BigInt(d.amount), taken.get(d.ref) ?? 0n);
  }
  const owed = loanOwed + deductionsOwed;
  return { total, loanOwed, deductionsOwed, net: left(total, owed),
    unrecovered: left(owed, total) };
}

/**
 * The settlement net of a payslip's leaver, or 0 when the settlement
 * was refused or there is none.
 */
export function settlementNetOf(p: Payslip, e: SnapshotEmployee): bigint {
  const s = p.settlement;
  if (s === null || s === undefined || s.status !== "computed") return 0n;
  return leaverNet(parseAed(s.total), inputsOf(e), takenByRef(p)).net;
}

/**
 * Whether a leaver's settlement can join the file: the same payee
 * account rule as the salary line (an approved account, or a signed-off
 * correction laid over it). No account: held, like other held payees.
 */
export const settlementHasAccount = (e: SnapshotEmployee): boolean =>
  accountOf(e) !== null;
