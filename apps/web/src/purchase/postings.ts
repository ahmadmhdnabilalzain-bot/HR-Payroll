import type { DemoState } from "../demo/state";
import type { Mode } from "../ledger/accounts";

/**
 * Journals the Purchase module asks for, as plain data derived from its
 * own state (contract rule 4). Area 4 builds it. The controller adds
 * `purchasePostings` to the ledger's posting hook at merge; this file
 * never touches ledger/books.ts or ledger/derive.ts.
 */
export interface PurchasePosting {
  id: string;
  date: string;
  by: string;
  detail: string;
  ruleId: string;
  lines: readonly { account: string; debit: bigint; credit: bigint }[];
}

export function purchasePostings(_s: Pick<DemoState, "purchase" |
  "payables">, _mode: Mode): PurchasePosting[] {
  return [];
}
