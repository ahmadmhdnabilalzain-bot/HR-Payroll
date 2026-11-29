import { ledgerFils, type LedgerFils } from "./money";
import type { PostingEventInput, PostingRule } from "./rules";

/**
 * The two clearing steps of the pay stream (Appendix B, LEDGER 24bq),
 * as posting rules like every other entry:
 *
 * - `salary-file-release`: the pay file was marked paid. Salaries
 *   payable (2110) are cleared to "payments released, not yet cleared"
 *   (1090).
 * - `statement-match`: the statement carries the file's debit. 1090 is
 *   cleared to the cash side, which is the mode's own: the cash
 *   account 1010 where the entity keeps books, the settlement control
 *   1095 where the client's own general ledger holds the cash.
 *
 * An event carries one amount in two terms that must be equal, so a
 * rule that posts only one side is refused by the engine as unused or
 * unbalanced, never half posted.
 */
export const CLEARING_EVENTS = ["salary-file-release",
  "statement-match"] as const;
export type ClearingEvent = (typeof CLEARING_EVENTS)[number];

export type ClearingMode = "sub-ledger" | "books";

/** The cash side of the clearing, by mode (the one place it is named). */
export const cashAccountOf = (mode: ClearingMode): string =>
  mode === "books" ? "1010" : "1095";

export function clearingRules(mode: ClearingMode): PostingRule[] {
  return [
    { id: "salary-file-release", version: 1, event: "salary-file-release",
      series: "PF", effectiveFrom: "2000-01-01", lines: [
        { account: "2110", side: "debit", term: "release.owed",
          dimension: "none" },
        { account: "1090", side: "credit", term: "release.cleared",
          dimension: "none" }] },
    { id: "statement-match", version: 1, event: "statement-match",
      series: "BM", effectiveFrom: "2000-01-01", lines: [
        { account: "1090", side: "debit", term: "release.cleared",
          dimension: "none" },
        { account: cashAccountOf(mode), side: "credit",
          term: "release.cash", dimension: "none" }] },
  ];
}

/** The event for one clearing step: the same amount on both sides. */
export function clearingEvent(event: ClearingEvent, amount: LedgerFils)
  : PostingEventInput {
  const a = ledgerFils(amount);
  return { event, groups: [{ department: null, headcount: 0,
    terms: event === "salary-file-release"
      ? { "release.owed": a, "release.cleared": a }
      : { "release.cleared": a, "release.cash": a } }] };
}
