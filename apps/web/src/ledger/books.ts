import type { DemoState } from "../demo/state";
import { assetPostings } from "../assets/postings";
import { purchasePostings, ACCRUED, RULE_GRNI, type PurchasePosting }
  from "../purchase/postings";
import { stockPort } from "../purchase/ports";
import { salesPostings } from "../sales/postings";
import { stockPostings } from "../stock/postings";
import { subscriptionsPostings } from "../subscriptions/postings";
import type { Mode } from "./accounts";
import type { BooksPosting } from "./derive";

/**
 * The books modules' journals, read by the ledger (LEDGER 24dh). Each
 * module states what happened as plain data and this list is the one
 * place the ledger reads them: sales invoices and receipts, stock
 * movements, fixed asset runs and disposals,
 * and the purchase module's goods received not billed. Because every list is
 * derived from the module's own state, taking a step back removes its
 * journal at once. Each posting has a stable id, so a journal posts
 * once however often the ledger is rebuilt.
 */
export function booksPostings(s: DemoState, mode: Mode): BooksPosting[] {
  return [...salesPostings(s, mode), ...stockPostings(s, mode),
    ...assetPostings(s, mode), ...subscriptionsPostings(s, mode),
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
