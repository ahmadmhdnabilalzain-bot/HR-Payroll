import { daysBetween, spreadRevenue } from "@payroll/engine";
import type { DemoState } from "../demo/state";
import { invoiceOf } from "./ports";
import type { Bill, Contract, Fils } from "./model";
import { DEFERRED, postingsOf } from "./postings";

/**
 * The deferred revenue schedule, pure. A bill's net is earned day by day
 * over its service days. Two kinds of bill are listed:
 *  - opening history (no Sales invoice): held outside the books, so it
 *    is NOT in account 2420;
 *  - a bill whose invoice a person has signed off in Sales: in the books,
 *    and what is still deferred is the 2420 balance.
 * A draft, voided or not yet invoiced bill is not deferred anywhere.
 */
export interface DefRow {
  bill: Bill;
  contract: Contract;
  inBooks: boolean;
  /** Earned: booked in a revenue run, or (opening) the days gone by. */
  earned: Fils;
  deferred: Fils;
  /** Still to earn, by month ("2026-11" to amount). */
  months: Record<string, Fils>;
}

export function deferredRows(s: DemoState, today: string): DefRow[] {
  const p = s.subs;
  const out: DefRow[] = [];
  for (const b of p.bills) {
    const c = p.contracts.find((x) => x.id === b.contractId);
    if (c === undefined || b.net <= 0) continue;
    const f = invoiceOf(s, b.invoiceId);
    const inBooks = !b.opening && f !== null && f.issued && !f.voided &&
      f.net === b.net;
    if (!b.opening && !inBooks) continue;
    const parts = spreadRevenue(b.net, b.from, b.to);
    const booked = new Set(p.recs.filter((r) => r.billId === b.id)
      .map((r) => r.month));
    let earned = 0;
    const months: Record<string, Fils> = {};
    for (const x of parts) {
      const gone = b.opening ? daysBetween(x.date, today) >= 0
        : booked.has(x.month);
      if (gone) earned += x.amount;
      else {
        // A month already over and not yet booked falls due this month.
        const key = daysBetween(x.date, today) >= 0 ? today.slice(0, 7)
          : x.month;
        months[key] = (months[key] ?? 0) + x.amount;
      }
    }
    out.push({ bill: b, contract: c, inBooks, earned,
      deferred: b.net - earned, months });
  }
  return out;
}

/** The tie-out: what the books hold in 2420, what lies outside them. */
export interface TieOut { booked: Fils; opening: Fils; total: Fils }

/** Account 2420 as this module's own journals leave it (credit less
 * debit): the figure the trial balance shows for the account. */
export function bookedDeferred(s: DemoState): Fils {
  let n = 0n;
  for (const j of postingsOf(s, s.subs)) {
    for (const l of j.lines) {
      if (l.account === DEFERRED) n += l.credit - l.debit;
    }
  }
  return Number(n);
}

export function tieOut(s: DemoState, today: string): TieOut {
  const rows = deferredRows(s, today);
  const opening = rows.filter((r) => !r.inBooks)
    .reduce((a, r) => a + r.deferred, 0);
  const booked = bookedDeferred(s);
  return { booked, opening, total: booked + opening };
}

/** The next `n` months, from the demo's month. */
export function monthKeys(today: string, n: number): string[] {
  const y = Number(today.slice(0, 4));
  const m = Number(today.slice(5, 7)) - 1;
  return Array.from({ length: n }, (_, k) => {
    const i = y * 12 + m + k;
    return `${Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, "0")}`;
  });
}
