import { cashAccountOf, type ClearingMode } from "./clearing";
import { ledgerFils, type LedgerFils } from "./money";
import type { PostingEventInput, PostingRule } from "./rules";

/**
 * The origination side of what a person owes the company (LEDGER 24bg
 * audit): the pay run credits staff loans (1110) and fines to recover
 * (1130) when it takes an instalment, so the receivable must be
 * debited when the loan is paid out or the charge is booked, or the
 * account would run negative. One event, `staff-origination`, one rule
 * per mode:
 *
 * - Dr 1110 for a loan paid out (`origination.loan`) or a salary
 *   advance paid out (`origination.advance`, e.g. leave salary in
 *   advance).
 * - Dr 1130 for a fine or damage charge booked (`origination.fine`).
 * - Cr the mode's cash side (`origination.cash`): the cash account
 *   1010 where the entity keeps books, the settlement control 1095
 *   where the client's own general ledger holds the cash. The one
 *   credit equals the sum of the debits, or the engine refuses the
 *   event; nothing is half posted.
 *
 * The receivable then nets to what is still owed: origination less
 * what the pay runs took (`receivableLeft`).
 */
export const ORIGINATION_EVENT = "staff-origination" as const;

export function originationRules(mode: ClearingMode): PostingRule[] {
  return [{ id: "staff-origination", version: 1, event: ORIGINATION_EVENT,
    series: "SO", effectiveFrom: "2000-01-01", lines: [
      { account: "1110", side: "debit", term: "origination.loan",
        dimension: "none" },
      { account: "1110", side: "debit", term: "origination.advance",
        dimension: "none" },
      { account: "1130", side: "debit", term: "origination.fine",
        dimension: "none" },
      { account: cashAccountOf(mode), side: "credit",
        term: "origination.cash", dimension: "none" }] }];
}

export type OriginationKind = "loan" | "advance" | "fine";

/** The event for one origination: the cash side equals the amount. */
export function originationEvent(kind: OriginationKind, amount: LedgerFils)
  : PostingEventInput {
  const a = ledgerFils(amount);
  const term = kind === "loan" ? "origination.loan"
    : kind === "advance" ? "origination.advance" : "origination.fine";
  return { event: ORIGINATION_EVENT, groups: [{ department: null,
    headcount: 0, terms: { [term]: a, "origination.cash": a } }] };
}

/**
 * What is still owed on a receivable: what was originated less what
 * the runs took, never below zero (an instalment past the balance is
 * the run's own clamp, not a negative receivable).
 */
export function receivableLeft(originated: bigint, taken: bigint): bigint {
  return taken >= originated ? 0n : originated - taken;
}
