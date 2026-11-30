import type { DemoState } from "../demo/state";
import { cashAccount, type Mode } from "../ledger/accounts";
import type { BooksPosting } from "../ledger/derive";
import type { PosState, Shift } from "./model";
import { SEEDED_SHIFTS } from "./seed";
import { statsOf, world, type Stats } from "./world";

/** The accounts a shift journal uses (the shared chart). */
export const SALES = "4010";
export const OUTPUT_VAT = "2310";
/** Card takings held with the demo terminal until they are settled. Added
 * to the chart for this module (accounts.ts, accounts.json). */
export const CARD_CLEARING = "1330";
/** Cash over and short: the count against what the till should hold. */
export const OVER_SHORT = "6320";
export const RULE = "pos-shift";

type Line = BooksPosting["lines"][number];

/** A signed amount on the debit side: a negative one is a credit. */
const dr = (account: string, n: number): Line[] => n === 0 ? []
  : [n > 0 ? { account, debit: BigInt(n), credit: 0n }
    : { account, debit: 0n, credit: BigInt(-n) }];
const cr = (account: string, n: number): Line[] => dr(account, -n);

/**
 * The lines of one closed shift, and nothing else (pure, so a test reads
 * them without a ledger):
 *
 * - Dr cash: cash taken, less cash refunded, plus the variance (so the
 *   cash account holds what was counted, not what was expected).
 * - Dr card clearing: card taken less card refunded.
 * - Cr sales: net sales less the net of returns (VAT excluded).
 * - Cr output VAT: the VAT of those sales less the VAT of returns.
 * - Cash over and short: the variance, on its own line. Short is a
 *   debit, over is a credit.
 *
 * Cost of goods sold is NOT here: stock posts it itself, per movement.
 */
export function shiftLines(st: Stats, variance: number, mode: Mode):
  Line[] {
  const cash = st.cashSales - st.cashRefunds;
  const card = st.cardSales - st.cardRefunds;
  return [...dr(cashAccount(mode), cash + variance),
    ...dr(CARD_CLEARING, card), ...cr(SALES, st.net - st.retNet),
    ...cr(OUTPUT_VAT, st.vat - st.retVat), ...dr(OVER_SHORT, -variance)];
}

/**
 * The journals the till asks for (ledger/books.ts): ONE per closed
 * shift, id `auto:pos:shift:<shift id>`, dated the day it closed. A shift
 * that is still open posts nothing, and neither does the seeded history
 * from before the ledger's window. Derived from the state, so nothing is
 * stored and a rebuild never doubles a journal.
 */
export function posPostings(s: DemoState, mode: Mode): BooksPosting[] {
  return postingsOf(s.pos, mode);
}

export function postingsOf(p: PosState, mode: Mode): BooksPosting[] {
  const w = world(p);
  const out: BooksPosting[] = [];
  for (const sh of w.shifts) {
    if (sh.status !== "closed" || SEEDED_SHIFTS.has(sh.id)) continue;
    const lines = shiftLines(statsOf(w, sh), sh.variance, mode);
    if (lines.length === 0) continue;
    out.push({ id: `auto:pos:shift:${sh.id}`, date: sh.closedOn,
      by: sh.closedBy, detail: detailOf(sh), lines, source: "pos",
      ruleId: RULE });
  }
  return out;
}

const detailOf = (sh: Shift): string => `Till shift ${sh.number}`;
