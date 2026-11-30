import type { DemoState } from "../demo/state";
import { assetPostings } from "../assets/postings";
import { purchasePostings } from "../purchase/postings";
import { salesPostings } from "../sales/postings";
import { stockPostings } from "../stock/postings";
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
    ...assetPostings(s, mode),
    // Goods received not billed, and its clearing (task 27).
    ...purchasePostings(s, mode).map((p): BooksPosting => ({ ...p,
      source: "purchase" })),
  ];
}
