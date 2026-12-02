import { addDays, isValidIsoDate } from "@payroll/engine";
import type {
  Customer,
  Invoice,
  InvoiceView,
  Quote,
  Receipt,
  SalesState,
  Shown,
  World,
} from "./model";
import {
  SEED_CUSTOMERS,
  SEED_INVOICES,
  SEED_QUOTES,
  SEED_RECEIPTS,
  SEED_STATEMENT,
  SEED_VOIDS,
} from "./seed";
import { totalsOf } from "./vat";

/** The due date: the invoice date plus the terms it was saved with. */
export const dueOf = (i: Pick<Invoice, "date" | "terms">): string =>
  isValidIsoDate(i.date) ? addDays(i.date, i.terms) : "";

function viewOf(i: Invoice, s: SalesState, receipts: readonly Receipt[])
  : InvoiceView {
  const v = s.voids[i.id] ?? SEED_VOIDS[i.id] ?? null;
  // Only a signed-off credit note (or a set-aside draft) is a void; one
  // still waiting, or declined, leaves the invoice as it is.
  const posted = v !== null && v.state === "done" ? v : null;
  const pending = v !== null && v.state !== "done" && i.state === "issued"
    ? v : null;
  const total = totalsOf(i.lines, i.date).total;
  // A reversed receipt no longer pays anything: the invoice owes it again.
  const received = receipts.filter((r) => r.reversal === null)
    .reduce((a, r) => a + r.allocs.filter((x) => x.invoiceId === i.id)
      .reduce((n, x) => n + x.amount, 0), 0);
  const shown: Shown = posted !== null ? "void" : i.state !== "issued"
    ? i.state : pending?.state === "waiting" ? "cn-waiting"
      : received >= total && total > 0 ? "paid"
        : received > 0 ? "part-paid" : "issued";
  return { ...i, void: posted, pendingVoid: pending, shown, dueDate:
    dueOf(i), total, received, owed: posted !== null || i.state !== "issued"
      ? 0 : Math.max(0, total - received) };
}

/**
 * The seeded rows and the ones made in the demo, as one world. An
 * invoice's "paid" and "part-paid" are worked out from the receipts
 * against it, so taking a receipt back needs no second edit.
 */
export function world(s: SalesState): World {
  const receipts = [...SEED_RECEIPTS, ...s.receipts];
  const customers = [...SEED_CUSTOMERS, ...s.customers].map((c): Customer =>
    s.edits[c.id] === undefined ? c : { ...c, ...s.edits[c.id]! });
  return { customers, quotes: [...SEED_QUOTES, ...s.quotes],
    invoices: [...SEED_INVOICES, ...s.invoices].map((i) =>
      viewOf(i, s, receipts)),
    receipts, statement: [...SEED_STATEMENT, ...s.statement] };
}

export const customerOf = (w: World, id: string): Customer | undefined =>
  w.customers.find((c) => c.id === id);

export const invoiceOf = (w: World, id: string): InvoiceView | undefined =>
  w.invoices.find((i) => i.id === id);

export const quoteOf = (w: World, id: string): Quote | undefined =>
  w.quotes.find((q) => q.id === id);

export const receiptOf = (w: World, id: string): Receipt | undefined =>
  w.receipts.find((r) => r.id === id);

export const receiptTotal = (r: Pick<Receipt, "allocs">): number =>
  r.allocs.reduce((a, x) => a + x.amount, 0);

/** Issued invoices of a customer with something still owed. One with a
 * credit note waiting for sign-off takes nothing until it is decided. */
export const openOf = (w: World, customerId: string): InvoiceView[] =>
  w.invoices.filter((i) => i.customerId === customerId && i.owed > 0 &&
    i.pendingVoid?.state !== "waiting");

/**
 * The other invoices this one may repeat: the same customer, the same
 * total and the same date, not voided and not a draft. A person may go
 * on with a reason; nothing is blocked on a guess.
 */
export function duplicatesOf(w: World, i: InvoiceView): InvoiceView[] {
  return w.invoices.filter((x) => x.id !== i.id && x.void === null &&
    x.state !== "draft" && x.customerId === i.customerId &&
    x.date === i.date && x.total === i.total);
}
