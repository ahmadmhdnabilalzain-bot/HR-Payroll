import type { DemoState } from "../demo/state";
import { assetPostings, assetsOpening } from "../assets/postings";
import { purchaseOpening, purchasePostings, ACCRUED, RULE_GRNI,
  type PurchasePosting } from "../purchase/postings";
import { stockPort } from "../purchase/ports";
import { posPostings } from "../pos/postings";
import { salesOpening, salesPostings, salesTaxRows, type SalesTaxRow }
  from "../sales/postings";
import { stockOpening, stockPostings } from "../stock/postings";
import type { Mode } from "./accounts";
import type { BooksPosting, OpeningPosting } from "./derive";
import { registerPostings } from "./register";
import { supplierOpening } from "./supplier";

/**
 * The books modules' journals, read by the ledger (LEDGER 24dh). Each
 * module states what happened as plain data and this list is the one
 * place the ledger reads them: sales invoices and receipts, stock
 * movements, fixed asset runs and disposals, the sales register's fee
 * income (ledger/register.ts), and the purchase module's goods received
 * not billed. Because every list is
 * derived from the module's own state, taking a step back removes its
 * journal at once. Each posting has a stable id, so a journal posts
 * once however often the ledger is rebuilt.
 */
export function booksPostings(s: DemoState, mode: Mode): BooksPosting[] {
  return [...salesPostings(s, mode), ...registerPostings(),
    ...stockPostings(s, mode),
    ...assetPostings(s, mode), ...posPostings(s, mode),
    // Goods received not billed, and its clearing (task 27).
    ...purchasePostings(s, mode).flatMap(withoutStockHalf).map(
      (p): BooksPosting => ({ ...p, source: "purchase" })),
  ];
}

/**
 * With stock on, a received item line is already journalled by stock's
 * own movement (Dr inventory, Cr 2020), so the receipt journal keeps
 * only the lines stock does not carry: the inventory debit and its
 * matching share of 2020 are left out (once per event, task 27). The
 * clearing journal is kept: it reverses what stock accrued.
 */
function withoutStockHalf(p: PurchasePosting): PurchasePosting[] {
  const st = stockPort();
  if (!st.on || p.ruleId !== RULE_GRNI) return [p];
  const mine = p.lines.filter((l) => l.account === st.account);
  if (mine.length === 0) return [p];
  const out = mine.reduce((n, l) => n + l.debit, 0n);
  const lines = p.lines.filter((l) => l.account !== st.account)
    .map((l) => l.account === ACCRUED ? { ...l, credit: l.credit - out }
      : l).filter((l) => l.debit !== 0n || l.credit !== 0n);
  return lines.length === 0 ? [] : [{ ...p, lines }];
}

/**
 * The DEMO OPENING journals (G2, owner order: no finance screen reads
 * empty or fails to tie). The sample company's seeded history from
 * before the ledger's window, as journals, so ONE trial balance, income
 * statement and balance sheet carry real figures before the pay run is
 * signed off, and each sub-ledger agrees with its control account:
 *
 * - sales: the seeded invoices, credit note and receipts (1310 is the
 *   aged receivables' total; 2310 the output VAT on them);
 * - supplier bills: the seeded bills booked and the paid proposal paid
 *   and matched (2010 is the bills booked and not paid; 1415 their VAT);
 * - stock: the opening count at its stored values (1320 is the stock
 *   valuation), against 3090 Opening balances;
 * - fixed assets: the brought-forward register at cost less its
 *   accumulated depreciation (the asset accounts are the register's
 *   net book value), against 3090 Opening balances.
 *
 * Each module states its own opening with its own posting lines (the
 * same functions its live journals use), so a figure here cannot drift
 * from the screen it ties to. Every id is stable ("open:..."), and each
 * is exactly the seeded rows the live journals leave out: a seeded row
 * a step made in the demo touches posts with that step instead, so
 * nothing posts twice after an undo or a rebuild. The pay run's journal
 * is added unchanged when it is signed off. They are labelled "Demo
 * opening" (series OB) wherever a journal is shown or exported.
 */
export function openingPostings(s: DemoState, mode: Mode,
  refs: Readonly<Record<string, string>> = {}): OpeningPosting[] {
  return [...salesOpening(s.sales, mode),
    ...supplierOpening(s.payables, mode, refs),
    ...stockOpening(s, mode), ...assetsOpening(s, mode),
    ...purchaseOpening(s, mode).map((p): OpeningPosting => ({ ...p,
      part: "purchase" }))];
}

export type { SalesTaxRow };

/** The sales documents of a period as the VAT return reads them (G6),
 * through the posting hook so the tax module never names Sales. Empty
 * when the Sales module is not in the copy. */
export function salesTaxDocs(s: Pick<DemoState, "sales">, from: string,
  to: string): SalesTaxRow[] {
  return salesTaxRows(s.sales, from, to);
}
