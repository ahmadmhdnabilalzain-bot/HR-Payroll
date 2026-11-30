import { daysBetween } from "@payroll/engine";
import type { DemoState } from "../demo/state";
import type { Mode } from "../ledger/accounts";
import type { BooksPosting } from "../ledger/derive";
import { invoiceOf } from "./ports";
import type { SubsState } from "./model";

/** The accounts a subscriptions journal uses (the shared chart). */
export const SALES = "4010";
export const DEFERRED = "2420";

type Line = BooksPosting["lines"][number];
const dr = (account: string, n: number): Line =>
  ({ account, debit: BigInt(n), credit: 0n });
const cr = (account: string, n: number): Line =>
  ({ account, debit: 0n, credit: BigInt(n) });

/**
 * The journals Subscriptions asks for (ledger/books.ts), derived from
 * its own state and what Sales invoicing says of each invoice. One
 * journal per event, with a stable id, so a rebuild never doubles one
 * and taking a step back removes its journal.
 *
 * Sales books an issued invoice as Dr 1310, Cr 4010 (net), Cr 2310 (VAT).
 * For a subscription bill, this module then:
 *  - defers the net when the invoice is issued: Dr 4010, Cr 2420;
 *  - books each month's share as the service is given: Dr 2420, Cr 4010;
 *  - when the invoice is voided, releases what is still deferred:
 *    Dr 2420, Cr 4010 (Sales reverses the invoice's own 4010 credit).
 * They sit in the sales series (the source union is the ledger's, left
 * as it is). With Sales invoicing off there is no invoice and no journal.
 * The opening history (no invoice) posts nothing.
 */
export function subscriptionsPostings(s: DemoState, _mode: Mode)
  : BooksPosting[] {
  return postingsOf(s, s.subs);
}

export function postingsOf(s: DemoState, p: SubsState): BooksPosting[] {
  const out: BooksPosting[] = [];
  const name = (id: string): string => p.contracts.find((c) =>
    c.id === id)?.party.name ?? "";
  for (const b of p.bills) {
    if (b.opening || b.invoiceId === null || b.net <= 0) continue;
    const f = invoiceOf(s, b.invoiceId);
    if (f === null || !f.issued || f.net !== b.net) continue;
    const who = `${name(b.contractId)} ${f.number}`;
    out.push({ id: `auto:subs:defer:${b.id}`, date: f.date, by: b.by,
      detail: `${who}, deferred`, lines: [dr(SALES, b.net),
        cr(DEFERRED, b.net)], source: "sales",
      ruleId: "subs-defer" });
    const mine = p.recs.filter((r) => r.billId === b.id);
    for (const r of mine) {
      out.push({ id: `auto:subs:rec:${r.id}`, date: r.date, by: r.by,
        detail: `${who}, ${r.month}`, lines: [dr(DEFERRED, r.amount),
          cr(SALES, r.amount)], source: "sales",
        ruleId: "subs-recognise" });
    }
    if (f.voided && f.voidDate !== "") {
      const left = b.net - mine.reduce((a, r) => a + r.amount, 0);
      if (left > 0) {
        const date = daysBetween(f.voidDate, f.date) > 0 ? f.date
          : f.voidDate;
        out.push({ id: `auto:subs:void:${b.id}`, date, by: b.by,
          detail: `${who}, released`, lines: [dr(DEFERRED, left),
            cr(SALES, left)], source: "sales",
          ruleId: "subs-release" });
      }
    }
  }
  return out;
}
