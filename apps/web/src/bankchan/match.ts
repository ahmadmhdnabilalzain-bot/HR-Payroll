import { fils } from "@payroll/engine";
import { billTotal } from "../payables/bills";
import type { Batch, World } from "../payables/model";
import { bankOf, billOf, supplierOf } from "../payables/world";
import { bare, pad, type NamedLine } from "../payrun/flow/channel";

/**
 * The supplier half of the bank channel (LEDGER 24cb): a batch's bills
 * as sent lines. The salary half, the loop and the match live in the
 * pay run (payrun/flow/channel.ts) and are re-exported here.
 */
export * from "../payrun/flow/channel";

/** A supplier batch's bills as sent lines, numbered 1 to n. */
export function batchSent(w: World, b: Batch): NamedLine[] {
  return b.billIds.flatMap((id, i): NamedLine[] => {
    const bill = billOf(w, id);
    if (bill === undefined) return [];
    const acct = bankOf(w, bill.supplierId);
    return [{ line: i + 1, reference: `${b.ref}-${pad(i + 1, 2)}`,
      name: supplierOf(w, bill.supplierId)?.name ?? "",
      account: acct === null ? "" : bare(acct.iban),
      fils: fils(BigInt(billTotal(bill))) }];
  });
}
