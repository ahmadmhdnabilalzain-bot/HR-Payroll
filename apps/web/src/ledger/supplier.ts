import { ledgerEvents } from "../payables/events";
import type { PayablesState } from "../payables/model";
import { SEED_BATCHES, SEED_BILLS } from "../payables/seed";
import { world } from "../payables/world";
import { cashAccount, type Mode } from "./accounts";
import type { SupplierPosting } from "./derive";

/**
 * Payables' events, read by the ledger (LEDGER 24bq). Payables states
 * what happened (`ledgerEvents`); this turns each event into the
 * journal it asks for, with the cash account of the ledger's mode.
 * Because the events are derived, taking a decision back removes its
 * journal at once.
 *
 * The seeded rows are history from before the ledger's window (three
 * booked bills and one paid proposal), so they post nothing and the
 * untouched story's figures do not move. A seeded bill that a proposal
 * made in the demo pays does post its booking, or the payment would
 * clear a payable that was never owed.
 */
const seeded = new Set<string>([...SEED_BILLS.map((b) => b.id),
  ...SEED_BATCHES.map((b) => b.id)]);

export function supplierPostings(p: PayablesState, mode: Mode,
  extraRefs: Readonly<Record<string, string>> = {}): SupplierPosting[] {
  const w = world(p);
  const mine = new Set(p.batches.filter((b) => b.state === "paid")
    .flatMap((b) => b.billIds));
  const out: SupplierPosting[] = [];
  for (const e of ledgerEvents(p, cashAccount(mode), extraRefs)) {
    const lines = e.lines.map((l) => ({ account: l.account,
      debit: l.debit as bigint, credit: l.credit as bigint }));
    if (e.kind === "bill-booked") {
      const b = w.bills.find((x) => x.id === e.billId);
      if (b === undefined || (seeded.has(b.id) && !mine.has(b.id))) continue;
      out.push({ id: `auto:supplier:bill:${e.billId}`, date: e.date,
        by: b.decidedBy ?? b.by, detail: `${e.supplierName} ${e.number}`,
        lines });
      continue;
    }
    const bt = w.batches.find((x) => x.id === e.batchId);
    if (bt === undefined || seeded.has(bt.id)) continue;
    if (e.kind === "batch-paid") {
      out.push({ id: `auto:supplier:paid:${e.batchId}`, date: e.date,
        by: bt.paidBy ?? bt.by, detail: `${e.ref}, paid`, lines });
    } else {
      out.push({ id: `auto:supplier:cleared:${e.batchId}`, date: e.date,
        by: bt.paidBy ?? bt.by, detail: `${e.ref}, matched`, lines });
    }
  }
  return out;
}
