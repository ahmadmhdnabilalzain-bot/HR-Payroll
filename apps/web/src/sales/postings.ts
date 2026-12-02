import type { DemoState } from "../demo/state";
import { cashAccount, type Mode } from "../ledger/accounts";
import type { BooksPosting, OpeningPosting } from "../ledger/derive";
import type { InvoiceView, SalesState, TaxCode } from "./model";
import { SEED_RECEIPTS, SEED_VOIDS, SEEDED_IDS } from "./seed";
import { customerOf, receiptTotal, world } from "./world";
import { lineNet, totalsOf } from "./vat";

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
 * The seeded rows are opening history from before the ledger's window:
 * they post as the demo opening (`salesOpening`), not here. A seeded
 * invoice that a receipt or a void made in the demo touches posts its
 * issue here instead, with that step, so it is booked exactly once.
 */
export function salesPostings(s: DemoState, mode: Mode): BooksPosting[] {
  return postingsOf(s.sales, mode);
}

/** Seeded invoices a step made in the demo touches: a receipt against
 * one, or a signed-off void of one. Their issue posts with that step, not
 * in the opening, so each journal posts once. A credit note still waiting
 * for sign-off posts nothing, so it does not touch the invoice. */
const touchedOf = (p: SalesState): Set<string> => new Set([
  ...p.receipts.flatMap((r) => r.allocs.map((x) => x.invoiceId)),
  ...Object.keys(p.voids).filter((id) => p.voids[id]!.state === "done")]);

export function postingsOf(p: SalesState, mode: Mode): BooksPosting[] {
  const w = world(p);
  const touched = touchedOf(p);
  const out: BooksPosting[] = [];
  const name = (id: string): string => customerOf(w, id)?.name ?? "";
  for (const i of w.invoices) {
    if (i.state !== "issued") continue;
    if (SEEDED_IDS.has(i.id) && !touched.has(i.id)) continue;
    const lines = issueLines(i);
    out.push({ id: `auto:sales:inv:${i.id}`, date: i.date,
      by: i.signedBy ?? i.by, detail: `${name(i.customerId)} ${i.number}`,
      lines, source: "sales", ruleId: "sales-invoice" });
    if (i.void === null || i.void.creditNo === "") continue;
    out.push({ id: `auto:sales:cn:${i.id}`, date: i.void.date,
      by: i.void.decidedBy ?? i.void.by,
      detail: `${name(i.customerId)} ${i.void.creditNo}, ` +
        `credits ${i.number}`, lines: swapped(lines), source: "sales",
      ruleId: "sales-credit-note" });
  }
  for (const r of p.receipts) {
    const n = receiptTotal(r);
    if (n === 0) continue;
    out.push({ id: `auto:sales:rcpt:${r.id}`, date: r.date, by: r.by,
      detail: `${r.ref}, ${r.reference}`, lines: [dr(cashAccount(mode), n),
        cr(RECEIVABLES, n)], source: "sales", ruleId: "sales-receipt" });
    if (r.reversal === null) continue;
    out.push({ id: `auto:sales:rcptrev:${r.id}`, date: r.reversal.date,
      by: r.reversal.by, detail: `${r.ref}, reversed`,
      lines: [dr(RECEIVABLES, n), cr(cashAccount(mode), n)], source: "sales",
      ruleId: "sales-receipt-reversal" });
  }
  return out;
}

/**
 * The DEMO OPENING journals of the seeded sales (ledger/books.ts, G2):
 * exactly the seeded rows `postingsOf` leaves out, with the same lines.
 * Each seeded invoice no demo step touches (Dr 1310, Cr 4010, Cr 2310),
 * the seeded credit note of a seeded void (the sides swapped) and each
 * seeded receipt (Dr the mode's cash account, Cr 1310). Together with
 * `postingsOf`, 1310 holds every issued invoice less its credit notes
 * and receipts: the aged receivables' total, to the fil.
 */
export function salesOpening(p: SalesState, mode: Mode): OpeningPosting[] {
  const w = world(p);
  const touched = touchedOf(p);
  const out: OpeningPosting[] = [];
  const name = (id: string): string => customerOf(w, id)?.name ?? "";
  for (const i of w.invoices) {
    if (!SEEDED_IDS.has(i.id) || touched.has(i.id)) continue;
    if (i.state !== "issued") continue;
    const lines = issueLines(i);
    out.push({ id: `open:sales:inv:${i.id}`, date: i.date,
      by: i.signedBy ?? i.by, detail: `${name(i.customerId)} ${i.number}`,
      lines, part: "sales", ruleId: "sales-invoice" });
    const v = SEED_VOIDS[i.id];
    if (v === undefined || v.creditNo === "") continue;
    out.push({ id: `open:sales:cn:${i.id}`, date: v.date,
      by: v.decidedBy ?? v.by,
      detail: `${name(i.customerId)} ${v.creditNo}, credits ${i.number}`,
      lines: swapped(lines), part: "sales", ruleId: "sales-credit-note" });
  }
  for (const r of SEED_RECEIPTS) {
    const n = receiptTotal(r);
    if (n === 0) continue;
    out.push({ id: `open:sales:rcpt:${r.id}`, date: r.date, by: r.by,
      detail: `${r.ref}, ${r.reference}`, lines: [dr(cashAccount(mode), n),
        cr(RECEIVABLES, n)], part: "sales", ruleId: "sales-receipt" });
  }
  return out;
}

/** One invoice's or credit note's lines of one tax code, as the VAT
 * return reads them (G6): plain data, worked out by this module. */
export interface SalesTaxRow {
  id: string;
  /** The invoice's id (for a link). */
  invoiceId: string;
  /** The customer and the invoice or credit note number. */
  label: string;
  date: string;
  credit: boolean;
  code: TaxCode;
  net: number;
  vat: number;
}

/**
 * The issued invoices and credit notes dated from `from` to `to`, one
 * row per tax code: the net of the lines and the VAT this module worked
 * out for each line (never worked out again). The same documents the
 * Sales screens list and the same lines the journals post, so the VAT
 * return's boxes tie to 4010 and 2310.
 */
export function salesTaxRows(p: SalesState, from: string, to: string)
  : SalesTaxRow[] {
  const w = world(p);
  const inside = (d: string): boolean => d >= from && d <= to;
  const rows = (i: InvoiceView, credit: boolean, date: string,
    number: string): SalesTaxRow[] => {
    const byLine = totalsOf(i.lines, i.date).byLine;
    const name = customerOf(w, i.customerId)?.name ?? "";
    return [...new Set(i.lines.map((l) => l.taxCode))].map((code) => {
      const mine = i.lines.filter((l) => l.taxCode === code);
      return { id: `${i.id}:${credit ? "cn:" : ""}${code}`,
        invoiceId: i.id, label: `${name}, ${number}`, date, credit, code,
        net: mine.reduce((n, l) => n + lineNet(l), 0),
        vat: mine.reduce((n, l) => n + (byLine[l.id] ?? 0), 0) };
    });
  };
  return w.invoices.filter((i) => i.state === "issued").flatMap((i) => {
    const v = i.void;
    return [...(inside(i.date) ? rows(i, false, i.date, i.number) : []),
      ...(v !== null && v.creditNo !== "" && inside(v.date)
        ? rows(i, true, v.date, v.creditNo) : [])];
  }).sort((a, b) => a.date.localeCompare(b.date) ||
    a.id.localeCompare(b.id));
}
