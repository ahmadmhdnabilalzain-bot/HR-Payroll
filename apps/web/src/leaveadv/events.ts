import {
  evaluateRule,
  ledgerFils,
  originationEvent,
  originationRules,
} from "@payroll/engine";
import type { OtherPosting } from "../ledger/derive";
import { stateOf, type LeaveAdvSlice } from "./model";

/**
 * THE INTERFACE FOR THE LEDGER (as otherpay/events.ts). A leave advance
 * posts nothing itself: this derives, from its own state, the journal
 * its payment asks for, and the ledger module posts it (ledger/sources
 * adds it to `others`). Derived, so it is never stored twice.
 *
 * - paid: the engine's `staff-origination` rule: Dr 1110 Staff loans
 *   and advances (what the employee now owes), Cr the mode's cash side
 *   (1010 where the entity keeps books, 1095 where the client's own
 *   ledger holds the cash). The pay run later credits 1110 as it takes
 *   the instalments, so the account nets to what is still owed.
 *
 * Until a person records the payment nothing is posted: a signed-off
 * advance has moved no money. It is "Not a payroll": never in the
 * payroll journal, the pay file or the month's headline figures.
 */
export type CashMode = "books" | "sub-ledger";

export function leaveAdvPostings(l: LeaveAdvSlice["leaveAdv"],
  mode: CashMode): OtherPosting[] {
  const rule = originationRules(mode)[0]!;
  const out: OtherPosting[] = [];
  for (const a of l.items) {
    if (stateOf(a) !== "paid" || a.paid === null) continue;
    const ev = evaluateRule(rule, originationEvent("advance",
      ledgerFils(BigInt(a.amount))));
    if (!ev.ok) continue;
    out.push({ id: `auto:leaveadv:${a.id}:paid`,
      date: a.paid.on.slice(0, 10), by: a.paid.by,
      detail: `${a.id}: leave salary in advance paid, not a payroll`,
      lines: ev.lines.map((x) => ({ account: x.accountCode,
        debit: x.debit, credit: x.credit })) });
  }
  return out;
}
