import { AccountPage } from "./AccountPage";
import { tabOf } from "./Controls";
import { Statements } from "./Statements";
import { SupplierPage } from "./SupplierPage";

/**
 * `#/books/statements`: the trial balance, income statement, balance
 * sheet and cash flow of a month, prepared from the ledger. Beside
 * them, `/account/<code>` (one account, with its running balance) and
 * `/supplier/<id>` (a supplier's bills, credit notes and payments).
 * Tabs: `/trial`, `/income`, `/balance`, `/cash`.
 */
export function StatementsPage(p: { rest: string[] }) {
  const [a, b] = p.rest;
  if (a === "account" && b !== undefined) return <AccountPage code={b} />;
  if (a === "supplier" && b !== undefined) return <SupplierPage id={b} />;
  return <Statements tab={tabOf(a)} />;
}
