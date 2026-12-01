import { ledgerFils, type Fils } from "@payroll/engine";
import type { Role } from "../demo/state";
import type { Draft, LedgerEvent } from "../ledger/state";
import { whyNotPrepare } from "../ledger/state";
import type { Why } from "../ledger/periods";
import type { PensionView } from "./model";

/**
 * The pension journal (LEDGER 24cx, follow-on): one manual journal a
 * month for the pension of the run, prepared through the ledger's own
 * prepare path (j-prepare), so a second person signs it off there. It is
 * a separate draft: the payroll journal, the pay file and the sealed
 * PR-0001 journal are never touched. Money is integer fils throughout.
 *
 * Accounts come from the chart and the built-in pay-run rule: 5110
 * "Employer social security" takes the employer share; 2140 "Social
 * security payable" takes the employee and employer shares; 2110
 * "Salaries payable, pay file" takes the employee share withheld from
 * pay, so the entry balances. Nothing here reads a clock: the date is
 * the last day of the run's month.
 */

export const PENSION_EXPENSE_ACCOUNT = "5110";
export const PENSION_PAYABLE_ACCOUNT = "2140";
export const PENSION_EMPLOYEE_DEBIT_ACCOUNT = "2110";

/** A run's month as "2026-11". */
export const periodOf = (year: number, month: number): string =>
  `${year}-${String(month).padStart(2, "0")}`;

/** The last calendar day of a month, as an ISO date (no clock). */
export function lastDayOf(year: number, month: number): string {
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30,
    31][month - 1] ?? 31;
  return `${periodOf(year, month)}-${String(days).padStart(2, "0")}`;
}

/**
 * Who may prepare the pension journal: HR only, and only a seat that
 * can act (not a read-only one). Everyone else sees the journal, never
 * the prepare button.
 */
export function mayPrepareJournal(role: Role, canAct: boolean,
  readOnly: boolean): boolean {
  return role === "hr" && canAct && !readOnly;
}

/** The memo that names the journal; the status is read by it. */
export const pensionMemo = (period: string): string =>
  `Pension journal ${period}`;

export interface PensionJournalPlan {
  period: string;
  draft: Draft;
  /** The employer share (debit 5110, credit 2140). */
  employer: Fils;
  /** The employee share (debit 2110, credit 2140). */
  employee: Fils;
}

/**
 * The journal for the run's computed pension rows, or null when no row
 * is computed (the switch is off, or every row is Not computed). Both
 * sides sum to employer + employee, so the entry always balances.
 */
export function planPensionJournal(view: PensionView)
  : PensionJournalPlan | null {
  const t = view.totals;
  if (!view.settings.computePension || t.pensionComputed === 0) return null;
  const period = periodOf(view.year, view.month);
  const employer = t.employerPayable;
  const employee = t.employee;
  const line = (account: string, debit: bigint, credit: bigint,
    note: string) => ({ account, debit: ledgerFils(debit),
      credit: ledgerFils(credit), note });
  const lines = [
    line(PENSION_EXPENSE_ACCOUNT, employer, 0n,
      "Employer pension share"),
    line(PENSION_EMPLOYEE_DEBIT_ACCOUNT, employee, 0n,
      "Employee pension share withheld from pay"),
    line(PENSION_PAYABLE_ACCOUNT, 0n, employee, "Employee pension share"),
    line(PENSION_PAYABLE_ACCOUNT, 0n, employer,
      "Employer pension share"),
  ].filter((l) => l.debit !== 0n || l.credit !== 0n);
  return {
    period, employer, employee,
    draft: {
      date: lastDayOf(view.year, view.month),
      memo: pensionMemo(period),
      reason: "Prepared from the pension report, as we read it; the " +
        "pay run and its file are not changed.",
      lines,
    },
  };
}

/** Why the pension journal may not be prepared now, or null. */
export type PensionJournalWhy = Why | "pension-off" | "pension-nothing" |
  "pension-already";

/** One journal a month: a period already prepared is refused. */
export const preparedFor = (journals: readonly { period: string }[],
  period: string): boolean => journals.some((j) => j.period === period);

export function whyNotPensionJournal(view: PensionView,
  journals: readonly { period: string }[], log: readonly LedgerEvent[])
  : PensionJournalWhy | null {
  if (!view.settings.computePension) return "pension-off";
  const plan = planPensionJournal(view);
  if (plan === null) return "pension-nothing";
  if (preparedFor(journals, plan.period)) return "pension-already";
  return whyNotPrepare(log, plan.draft);
}

export type JournalStatus = "waiting" | "signed" | "declined";

/**
 * Where a period's pension journal stands in the ledger, read from the
 * ledger's own log: prepared (waiting), then signed off or declined.
 * Null when no pension journal was prepared for the period.
 */
export function journalStatusOf(log: readonly LedgerEvent[],
  period: string): JournalStatus | null {
  const memo = pensionMemo(period);
  const prep = log.find((e): e is Extract<LedgerEvent,
    { kind: "j-prepare" }> => e.kind === "j-prepare" && e.memo === memo);
  if (prep === undefined) return null;
  const dec = log.find((e): e is Extract<LedgerEvent,
    { kind: "j-decide" }> => e.kind === "j-decide" && e.of === prep.seq);
  if (dec === undefined) return "waiting";
  return dec.verdict === "sign" ? "signed" : "declined";
}

