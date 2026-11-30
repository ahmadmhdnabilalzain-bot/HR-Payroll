import { demoFeed, type FeedLine } from "@payroll/engine";
import type { BankStatement } from "../demo/data/recon-types";

/**
 * The Demo feed's source: the fictional statement the reconciliation
 * already holds, handed over as feed lines. The reconciliation's own
 * model is reused, so a line that arrives by feed is the same line the
 * matching sees. Pure: no clock, no randomness, no network.
 */
export function feedLinesOf(st: BankStatement): FeedLine[] {
  return st.lines.map((l) => ({ reference: l.reference, date: l.date,
    valueDate: l.valueDate, narrative: l.narrative,
    direction: l.direction, amount: l.amount }));
}

/** The Demo feed over one month's statement. */
export const demoFeedOf = (st: BankStatement) =>
  demoFeed(feedLinesOf(st));
