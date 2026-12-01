import { DEFAULT_TENANT } from "@payroll/tenant";
import { ledgerFils, type RecurTemplate } from "@payroll/engine";
import { tenantIdOf } from "../../tenant/tenant";
import type { BooksEvent } from "../types";

/**
 * The recurring journals the demonstration opens with (LEDGER 24dm, the
 * build-list row "Recurring journals"): two templates saved by HR, both
 * starting in January 2027, so none is due on the demo's clock, none has
 * run and no journal waits for sign-off. The page therefore opens filled
 * while the default story's figures, tasks and decisions stay as they
 * were. Every amount is fictional and in dirhams (integer fils).
 */
const f = ledgerFils;
const SEED_BY = "emp-028";
const SEED_ON = "2026-10-24";

const TEMPLATES: readonly RecurTemplate[] = [
  { id: "rt-seed-dep", name: "Depreciation on computer equipment",
    memo: "Depreciation, computer equipment",
    reason: "Straight-line depreciation booked by hand each month.",
    frequency: "monthly", start: "2027-01", end: null, dayRule: "last",
    lines: [
      { account: "6130", debit: f(125_000n), credit: f(0n),
        note: "Fixed asset register, computer equipment" },
      { account: "1215", debit: f(0n), credit: f(125_000n),
        note: "Accumulated depreciation, computer equipment" },
    ] },
  { id: "rt-seed-chg", name: "Bank account charges accrual",
    memo: "Account charges accrued for the quarter",
    reason: "Account charges billed quarterly in arrears are accrued " +
      "at each quarter end.",
    frequency: "quarterly", start: "2027-01", end: "2027-12",
    dayRule: "last",
    lines: [
      { account: "6310", debit: f(30_000n), credit: f(0n),
        note: "Account charges for the quarter" },
      { account: "2020", debit: f(0n), credit: f(30_000n),
        note: "Accrued expenses, bank" },
    ] },
];

/**
 * The seeded saves, read beside the books log and never written into it.
 * Their seq is 0: the log numbers its own entries from 1 (BOOKS_INITIAL),
 * so a seeded entry can never share a number with a real one.
 */
export const RECURRING_SEED: readonly BooksEvent[] = TEMPLATES.map(
  (template) => ({ kind: "recurring-save", template, seq: 0,
    by: SEED_BY, on: SEED_ON }) as BooksEvent);

/**
 * The seed for the company on screen: Zarqan Demo Bank's default story
 * only. Any other company (another tenant id) reads none of it.
 */
export function recurringSeed(): readonly BooksEvent[] {
  const search = typeof location === "undefined" ? "" : location.search;
  return tenantIdOf(search) === DEFAULT_TENANT ? RECURRING_SEED : [];
}
