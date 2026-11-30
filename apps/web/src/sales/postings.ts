import type { DemoState } from "../demo/state";
import { cashAccount, type Mode } from "../ledger/accounts";
import type { BooksPosting } from "../ledger/derive";
import type { InvoiceView, SalesState } from "./model";
import { SEEDED_IDS } from "./seed";
import { customerOf, receiptTotal, world } from "./world";
import { totalsOf } from "./vat";

/** The accounts a sales journal uses (the shared chart). */
export const RECEIVABLES = "1310";
export const SALES = "4010";
export const OUTPUT_VAT = "2310";

type Line = BooksPosting["lines"][number];
const dr = (account: string, n: number): Line =>
  ({ account, debit: BigInt(n), credit: 0n });
const cr = (account: string, n: number): Line =>
  ({ account, debit: 0n, credit: BigInt(n) });

/** The issue journal's lines: what is owed, the sales, the output VAT
 * (a zero line is left out). One revenue account today. */
export function issueLines(i: Pick<InvoiceView, "lines" | "date">)
  : Line[] {
  const t = totalsOf(i.lines, i.date);
  return [dr(RECEIVABLES, t.total), cr(SALES, t.net),
    ...(t.vat > 0 ? [cr(OUTPUT_VAT, t.vat)] : [])];
}

const swapped = (ls: readonly Line[]): Line[] => ls.map((l) =>
  ({ account: l.account, debit: l.credit, credit: l.debit }));

/**
 * The journals Sales asks for (ledger/books.ts), derived from its state:
 * an issued invoice (Dr 1310, Cr 4010, Cr 2310), its credit note when
 * it is voided (the same lines, sides swapped, as its own journal) and
 * a receipt (Dr the mode's cash account, Cr 1310). Ids are stable, so
 * each posts once; taking a step back removes its journal.
 *
 * The seeded rows are opening history from before the ledger's window
 * and post nothing. A seeded invoice that a receipt or a void made in
 * the demo touches does post its issue, or that step would clear a
 * receivable that was never booked.
 */
export function salesPostings(s: DemoState, mode: Mode): BooksPosting[] {
  return postingsOf(s.sales, mode);
}

export function postingsOf(p: SalesState, mode: Mode): BooksPosting[] {
  const w = world(p);
  const touched = new Set([...p.receipts.flatMap((r) =>
    r.allocs.map((x) => x.invoiceId)), ...Object.keys(p.voids)]);
  const out: BooksPosting[] = [];
  const name = (id: string): string => customerOf(w, id)?.name ?? "";
  for (const i of w.invoices) {
    if (i.state !== "issued") continue;
    if (SEEDED_IDS.has(i.id) && !touched.has(i.id)) continue;
    const lines = issueLines(i);
    out.push({ id: `auto:sales:inv:${i.id}`, date: i.date,
      by: i.signedBy ?? i.by, detail: `${name(i.customerId)} ${i.number}`,
      lines, source: "sales", ruleId: "sales-invoice" });
    if (i.void === null || i.void.creditNo === "" ||
      p.voids[i.id] === undefined) continue;
    out.push({ id: `auto:sales:cn:${i.id}`, date: i.void.date,
      by: i.void.by, detail: `${name(i.customerId)} ${i.void.creditNo}, ` +
        `credits ${i.number}`, lines: swapped(lines), source: "sales",
      ruleId: "sales-credit-note" });
  }
  for (const r of p.receipts) {
    const n = receiptTotal(r);
    if (n === 0) continue;
    out.push({ id: `auto:sales:rcpt:${r.id}`, date: r.date, by: r.by,
      detail: `${r.ref}, ${r.reference}`, lines: [dr(cashAccount(mode), n),
        cr(RECEIVABLES, n)], source: "sales", ruleId: "sales-receipt" });
  }
  return out;
}
