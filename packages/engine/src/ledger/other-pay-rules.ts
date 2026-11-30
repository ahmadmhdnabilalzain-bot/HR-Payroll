import { ledgerFils, type LedgerFils } from "./money";
import type { PostingEventInput, PostingRule } from "./rules";

/**
 * The two journals of an Other payment (LEDGER 24ba, spec 10a). It is
 * not a payroll: its own events, its own series (OP), never the pay
 * run's journal.
 *
 * - `other-payment` (the accrual, on the final sign-off): Dr 5090
 *   Other pay, Cr 2020 Accrued expenses (2130 for a reimbursement).
 * - `other-payment-release` (on payment): Dr what is owed, Cr 1090
 *   Payments released, not yet cleared. The statement match that
 *   follows is the pay file's own `statement-match` (1090 to cash).
 *
 * Money already booked as owed in 2110 (a line the institution
 * returned) is never expensed twice: it has no accrual at all, and its
 * release clears 2110 directly. A settlement has no link to a booked
 * final settlement here, so it is accrued like the other types.
 */
export const OTHER_PAY_EVENTS = ["other-payment",
  "other-payment-release"] as const;

export const OTHER_PAY_TYPES = ["bonus", "commission", "settlement",
  "reimbursement", "rectification"] as const;
export type OtherPayType = (typeof OTHER_PAY_TYPES)[number];

export const otherPayRules: readonly PostingRule[] = [
  { id: "other-payment", version: 1, event: "other-payment", series: "OP",
    effectiveFrom: "2000-01-01", lines: [
      { account: "5090", side: "debit", term: "earnings.other-pay",
        dimension: "none" },
      { account: "2020", side: "credit", term: "other.owed",
        dimension: "none" },
      { account: "2130", side: "credit", term: "other.reimbursement",
        dimension: "none" }] },
  { id: "other-payment-release", version: 1,
    event: "other-payment-release", series: "OP",
    effectiveFrom: "2000-01-01", lines: [
      { account: "2020", side: "debit", term: "other.owed",
        dimension: "none" },
      { account: "2130", side: "debit", term: "other.reimbursement",
        dimension: "none" },
      { account: "2110", side: "debit", term: "release.owed",
        dimension: "none" },
      { account: "1090", side: "credit", term: "release.cleared",
        dimension: "none" }] },
];

export interface OtherPayFacts {
  type: OtherPayType;
  /** A rectification of a line the institution returned. */
  returnedLine: boolean;
}

/**
 * True when the amount is already owed in salaries payable (2110): a
 * returned line (the file's journal left it open). A settlement is not
 * assumed booked: with no source id of a final settlement to require,
 * treating it as booked could pay a leaver twice.
 */
export const clearsSalariesPayable = (f: OtherPayFacts): boolean =>
  f.returnedLine;

const one = (terms: Record<string, LedgerFils>)
  : PostingEventInput["groups"] =>
  [{ department: null, headcount: 1, terms }];

/** The accrual, or null when nothing is expensed (see above). */
export function otherPayAccrual(f: OtherPayFacts, amount: bigint)
  : PostingEventInput | null {
  if (clearsSalariesPayable(f)) return null;
  const a = ledgerFils(amount);
  return { event: "other-payment", groups: one({
    "earnings.other-pay": a,
    ...(f.type === "reimbursement" ? { "other.reimbursement": a }
      : { "other.owed": a }) }) };
}

/** The release on payment: what was owed is cleared to 1090. */
export function otherPayRelease(f: OtherPayFacts, amount: bigint)
  : PostingEventInput {
  const a = ledgerFils(amount);
  const owed: Record<string, LedgerFils> = clearsSalariesPayable(f)
    ? { "release.owed": a }
    : f.type === "reimbursement" ? { "other.reimbursement": a }
    : { "other.owed": a };
  return { event: "other-payment-release",
    groups: one({ ...owed, "release.cleared": a }) };
}
