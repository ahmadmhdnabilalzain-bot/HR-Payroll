import { ledgerEvents } from "../payables/events";
import type { PayablesState } from "../payables/model";
import { SEED_BATCHES, SEED_BILLS } from "../payables/seed";
import { world } from "../payables/world";
import { cashAccount, type Mode } from "./accounts";
import type { OpeningPosting, SupplierPosting } from "./derive";

/**
 * Payables' events, read by the ledger (LEDGER 24bq). Payables states
 * what happened (`ledgerEvents`); this turns each event into the
 * journal it asks for, with the cash account of the ledger's mode.
 * Because the events are derived, taking a decision back removes its
 * journal at once.
 *
 * The seeded rows are history from before the ledger's window (four
 * booked bills and one paid proposal): they are not live journals, they
 * post as the DEMO OPENING (`supplierOpening`, G2). A seeded bill that a
 * proposal made in the demo pays posts its booking here instead, with
 * the payment, so the booking is in the books exactly once.
 */
const seeded = new Set<string>([...SEED_BILLS.map((b) => b.id),
  ...SEED_BATCHES.map((b) => b.id)]);

export function supplierPostings(p: PayablesState, mode: Mode,
  extraRefs: Readonly<Record<string, string>> = {}): SupplierPosting[] {
  return split(p, mode, extraRefs).live;
}

/**
 * The DEMO OPENING journals of the seeded payables (ledger/books.ts,
 * G2): exactly the events `supplierPostings` leaves out, with the same
 * lines. The seeded bills no demo proposal pays are booked (Dr expense,
 * Dr 1415, Cr 2010), and the seeded paid proposal is paid and matched
 * (Dr 2010, Cr 1090; Dr 1090, Cr cash). Together, 2010 holds the booked
 * bills not yet paid: the payables total, to the fil.
 */
export function supplierOpening(p: PayablesState, mode: Mode,
  extraRefs: Readonly<Record<string, string>> = {}): OpeningPosting[] {
  return split(p, mode, extraRefs).opening.map((o) => ({ ...o,
    id: o.id.replace(/^auto:/, "open:"), part: "supplier",
    ruleId: "supplier-payables" }));
}

/** Every payables event as its journal, split into the live ones and
 * the seeded history (one rule, so a journal is in exactly one). */
function split(p: PayablesState, mode: Mode,
  extraRefs: Readonly<Record<string, string>>): { live: SupplierPosting[];
  opening: SupplierPosting[] } {
  const w = world(p);
  const mine = new Set(p.batches.filter((b) => b.state === "paid")
    .flatMap((b) => b.billIds));
  const live: SupplierPosting[] = [];
  const opening: SupplierPosting[] = [];
  for (const e of ledgerEvents(p, cashAccount(mode), extraRefs)) {
    const lines = e.lines.map((l) => ({ account: l.account,
      debit: l.debit as bigint, credit: l.credit as bigint }));
    if (e.kind === "bill-booked") {
      const b = w.bills.find((x) => x.id === e.billId);
      if (b === undefined) continue;
      (seeded.has(b.id) && !mine.has(b.id) ? opening : live).push({
        id: `auto:supplier:bill:${e.billId}`, date: e.date,
        by: b.decidedBy ?? b.by, detail: `${e.supplierName} ${e.number}`,
        lines });
      continue;
    }
    const bt = w.batches.find((x) => x.id === e.batchId);
    if (bt === undefined) continue;
    const into = seeded.has(bt.id) ? opening : live;
    if (e.kind === "batch-paid") {
      into.push({ id: `auto:supplier:paid:${e.batchId}`, date: e.date,
        by: bt.paidBy ?? bt.by, detail: `${e.ref}, paid`, lines });
    } else {
      into.push({ id: `auto:supplier:cleared:${e.batchId}`, date: e.date,
        by: bt.paidBy ?? bt.by, detail: `${e.ref}, matched`, lines });
    }
  }
  return { live, opening };
}
