import { billTotal } from "./bills";
import type {
  PayAcct,
  BankChange,
  Batch,
  Bill,
  Fils,
  PayablesState,
  StatementLine,
  Supplier,
  World,
} from "./model";
import {
  SEED_BATCHES,
  SEED_BILLS,
  SEED_CHANGES,
  SEED_STATEMENT,
  SEED_SUPPLIERS,
} from "./seed";

/** A batch that still holds its bills: nothing else may take them. */
export const isLive = (b: Batch): boolean => b.state !== "declined";

/**
 * The seeded rows and the ones made in the demo, as one world. A bill
 * is "paid" when a paid batch holds it: its stored state is never
 * "paid", so taking a batch back needs no second edit and a bill can
 * only be paid by the one batch that holds it.
 */
export function world(p: PayablesState): World {
  const batches = [...SEED_BATCHES, ...p.batches];
  const paid = new Set(batches.filter((b) => b.state === "paid")
    .flatMap((b) => b.billIds));
  const bills = [...SEED_BILLS, ...p.bills].map((b): Bill =>
    paid.has(b.id) ? { ...b, state: "paid" } : b);
  const suppliers = [...SEED_SUPPLIERS, ...p.suppliers].map((s): Supplier =>
    p.edits[s.id] === undefined ? s : { ...s, ...p.edits[s.id]! });
  return { suppliers, changes: [...SEED_CHANGES, ...p.changes], bills,
    batches, statement: [...SEED_STATEMENT, ...p.statement] };
}

export const supplierOf = (w: World, id: string): Supplier | undefined =>
  w.suppliers.find((s) => s.id === id);

export const billOf = (w: World, id: string): Bill | undefined =>
  w.bills.find((b) => b.id === id);

export const batchOf = (w: World, id: string): Batch | undefined =>
  w.batches.find((b) => b.id === id);

/** The payment account in force: the latest one a second person signed. */
export function bankOf(w: World, supplierId: string): PayAcct | null {
  const done = w.changes.filter((c) => c.supplierId === supplierId &&
    c.state === "signed-off");
  return done.length === 0 ? null : done[done.length - 1]!.acct;
}

/** A request for a new detail that no one has decided yet. */
export const pendingChange = (w: World, supplierId: string):
  BankChange | undefined => w.changes.find((c) =>
  c.supplierId === supplierId && c.state === "waiting");

/** The batch that holds a bill now, if any. */
export const holdingBatch = (w: World, billId: string): Batch | undefined =>
  w.batches.find((b) => isLive(b) && b.billIds.includes(billId));

export type Hold = "not-booked" | "in-batch" | "no-acct" | "acct-waiting"
  | "gone";

/** Why a bill cannot go into a new batch, or null when it can. */
export function holdOf(w: World, billId: string): Hold | null {
  const b = billOf(w, billId);
  if (b === undefined) return "gone";
  if (b.state !== "booked") return b.state === "paid" ? "in-batch"
    : "not-booked";
  if (holdingBatch(w, billId) !== undefined) return "in-batch";
  if (pendingChange(w, b.supplierId) !== undefined) return "acct-waiting";
  if (bankOf(w, b.supplierId) === null) return "no-acct";
  return null;
}

export const batchTotal = (w: World, b: Batch): Fils =>
  b.billIds.reduce((a, id) => {
    const bill = billOf(w, id);
    return a + (bill === undefined ? 0 : billTotal(bill));
  }, 0);

/** How a paid batch was found on the account statement. */
export interface Matched {
  batchId: string;
  /** The statement lines that cover it, whole or per supplier. */
  lineIds: string[];
  how: "reference" | "supplier";
}

export interface Reconciliation {
  matched: Matched[];
  /** Paid batches with nothing on the statement yet. */
  notOnStatement: string[];
  /** Statement lines no payment explains. */
  unexplained: StatementLine[];
}

const alnum = (t: string): string => t.toLowerCase().replace(/[^a-z0-9]/g, "");

/** The first word of a name long enough to say whose it is. */
const firstWord = (n: string): string =>
  alnum(n.split(/\s+/)[0] ?? "");

/**
 * Which statement lines confirm which paid batch. A line covers a
 * batch when its amount is the batch total and its text carries the
 * batch's reference. Failing that, a batch of one bill is covered by a
 * line of the bill's amount that names the supplier. A payment may also
 * carry a second reference (a cheque number, from `extraRefs` by batch
 * id). A line is used once. Nothing is guessed from an amount alone.
 */
export function reconcile(w: World,
  extraRefs: Readonly<Record<string, string>> = {}): Reconciliation {
  const used = new Set<string>();
  const matched: Matched[] = [];
  const notOn: string[] = [];
  for (const b of w.batches.filter((x) => x.state === "paid")) {
    const total = batchTotal(w, b);
    // A reference a payment also carries (a PRO cheque's number).
    const refs = [alnum(b.ref), alnum(extraRefs[b.id] ?? "")]
      .filter((r) => r !== "");
    const byRef = w.statement.find((l) => !used.has(l.id) &&
      l.amount === total && refs.some((r) => alnum(l.text).includes(r)));
    if (byRef !== undefined) {
      used.add(byRef.id);
      matched.push({ batchId: b.id, lineIds: [byRef.id], how: "reference" });
      continue;
    }
    const only = b.billIds.length === 1 ? billOf(w, b.billIds[0]!) : undefined;
    const name = only === undefined ? undefined :
      supplierOf(w, only.supplierId)?.name;
    const byName = name === undefined ? undefined : w.statement.find((l) =>
      !used.has(l.id) && l.amount === total &&
      alnum(l.text).includes(firstWord(name)) && firstWord(name).length >= 4);
    if (byName !== undefined) {
      used.add(byName.id);
      matched.push({ batchId: b.id, lineIds: [byName.id], how: "supplier" });
    } else notOn.push(b.id);
  }
  return { matched, notOnStatement: notOn,
    unexplained: w.statement.filter((l) => !used.has(l.id)) };
}

/** Has the account statement confirmed this batch? */
export const confirmedBatch = (r: Reconciliation, batchId: string):
  boolean => r.matched.some((m) => m.batchId === batchId);

/** The batch a paid bill was paid in, and whether the statement confirms. */
export function billConfirmed(w: World, r: Reconciliation, billId: string)
  : boolean {
  const b = w.batches.find((x) => x.state === "paid" &&
    x.billIds.includes(billId));
  return b !== undefined && confirmedBatch(r, b.id);
}
