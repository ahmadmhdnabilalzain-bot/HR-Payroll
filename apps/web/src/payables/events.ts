import {
  ledgerFils,
  LEDGER_ZERO,
  type LedgerFils,
  type PostingEventInput,
} from "@payroll/engine";
import { billTotal, billVat, postingEventOf } from "./bills";
import {
  CASH_ACCOUNT,
  INPUT_VAT_HELD,
  RELEASED_NOT_CLEARED,
  TRADE_PAYABLES,
} from "./chart";
import type { PayablesState } from "./model";
import {
  batchTotal,
  reconcile,
  supplierOf,
  world,
} from "./world";

/**
 * THE INTERFACE FOR THE LEDGER MODULE. Payables posts nothing. It
 * states, as plain data derived from its own state, what has happened
 * and which journal lines that suggests. The ledger module reads
 * `ledgerEvents(state.payables)` and posts (or ignores) them. Amounts
 * are the engine's `LedgerFils` (bigint); the web state keeps whole
 * fils in an integer, and the events convert (a safe integer always
 * fits). Because
 * the list is derived, taking a decision back removes its event at
 * once and nothing needs un-posting by hand.
 *
 * - `bill-booked`: a second person signed the bill off. `posting` is
 *   the engine's own `PostingEventInput` for event "bill" (one group
 *   per account and tax code, with bill.net, bill.vat, bill.gross), so
 *   the ledger can feed it to the posting rules unchanged. `lines` is
 *   the journal the engine's BILL_RULE_DEFS data suggests (net to each
 *   coded account, the VAT to 1415, the total owed to 2010). The live
 *   bill rule is the company's own and needs two people to sign it
 *   off; these lines are a suggestion, not a rule.
 * - `batch-paid`: someone marked a signed-off batch as paid. The engine
 *   has no event for it, so the shape is this module's own: 2010 owed
 *   is cleared to 1090 "released, not yet cleared".
 * - `payment-cleared`: the account statement carries a line that matches
 *   the paid batch; 1090 moves to the cash account, which the ledger
 *   names for its mode (1010 in B, 1095 in S: `cashAccount`); the
 *   second argument of `ledgerEvents`, 1010 when left out.
 *
 * VAT recoverability is not decided here: the VAT goes to the "held
 * pending" account 1415, as the engine's bill rule does.
 */
export interface SuggestedLine {
  account: string;
  debit: LedgerFils;
  credit: LedgerFils;
}

export type LedgerEvent =
  | { kind: "bill-booked"; billId: string; supplierId: string;
    supplierName: string; number: string; date: string;
    posting: PostingEventInput; net: LedgerFils; vat: LedgerFils;
    gross: LedgerFils;
    lines: SuggestedLine[] }
  | { kind: "batch-paid"; batchId: string; ref: string; date: string;
    total: LedgerFils; items: { billId: string; supplierId: string;
      amount: LedgerFils }[]; lines: SuggestedLine[] }
  | { kind: "payment-cleared"; batchId: string; ref: string; date: string;
    total: LedgerFils; statementLineIds: string[]; lines: SuggestedLine[] };

const lf = (n: number): LedgerFils => ledgerFils(BigInt(n));
const dr = (account: string, amount: number): SuggestedLine =>
  ({ account, debit: lf(amount), credit: LEDGER_ZERO });
const cr = (account: string, amount: number): SuggestedLine =>
  ({ account, debit: LEDGER_ZERO, credit: lf(amount) });

export function ledgerEvents(p: PayablesState,
  cash: string = CASH_ACCOUNT,
  extraRefs: Readonly<Record<string, string>> = {}): LedgerEvent[] {
  const w = world(p);
  const out: LedgerEvent[] = [];
  for (const b of w.bills) {
    if (b.state !== "booked" && b.state !== "paid") continue;
    const s = supplierOf(w, b.supplierId);
    const posting = postingEventOf(b, s);
    const net = b.lines.reduce((a, l) => a + l.net, 0);
    const vat = billVat(b);
    const byAccount = new Map<string, number>();
    for (const l of b.lines) {
      byAccount.set(l.account, (byAccount.get(l.account) ?? 0) + l.net);
    }
    out.push({ kind: "bill-booked", billId: b.id, supplierId: b.supplierId,
      supplierName: s?.name ?? "", number: b.number,
      date: b.decidedOn ?? b.issueDate, posting, net: lf(net), vat: lf(vat),
      gross: lf(billTotal(b)), lines: [
        ...[...byAccount].map(([a, n]) => dr(a, n)),
        ...(vat > 0 ? [dr(INPUT_VAT_HELD, vat)] : []),
        cr(TRADE_PAYABLES, billTotal(b))] });
  }
  const rec = reconcile(w, extraRefs);
  for (const bt of w.batches) {
    if (bt.state !== "paid" || bt.paidOn === null) continue;
    const total = batchTotal(w, bt);
    out.push({ kind: "batch-paid", batchId: bt.id, ref: bt.ref,
      date: bt.paidOn, total: lf(total), items: bt.billIds.map((id) => {
        const bill = w.bills.find((x) => x.id === id)!;
        return { billId: id, supplierId: bill.supplierId,
          amount: lf(billTotal(bill)) };
      }), lines: [dr(TRADE_PAYABLES, total),
        cr(RELEASED_NOT_CLEARED, total)] });
    const m = rec.matched.find((x) => x.batchId === bt.id);
    if (m === undefined) continue;
    const last = w.statement.filter((l) => m.lineIds.includes(l.id))
      .map((l) => l.date).sort().pop() ?? bt.paidOn;
    out.push({ kind: "payment-cleared", batchId: bt.id, ref: bt.ref,
      date: last, total: lf(total), statementLineIds: m.lineIds,
      lines: [dr(RELEASED_NOT_CLEARED, total), cr(cash, total)] });
  }
  return out;
}

/** Debits and credits of an event's suggested lines. */
export const linesBalance = (lines: readonly SuggestedLine[]): boolean =>
  lines.reduce((a, l) => a + l.debit, 0n) ===
  lines.reduce((a, l) => a + l.credit, 0n);
