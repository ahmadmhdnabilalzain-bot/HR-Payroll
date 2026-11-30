import { purchaseNet } from "@payroll/engine";
import { workOutVat } from "../payables/bills";
import type { BillLine, World } from "../payables/model";
import type { BillInput } from "../payables/state";
import { mayMatch, type Seat } from "./access";
import { matchOf } from "./derive";
import { reasonOk } from "./helpers";
import type { Invoice, Order, PurchaseState } from "./model";
import { mayBillOn } from "./receipt-derive";

/**
 * Handing a matched bill to Payables (contract rule 3, the payables
 * port). A bill that matches, or matches within the company's
 * tolerances, may be handed over by the finance seat. One that does
 * not may be handed over only with a reason, and only by a finance
 * seat or the General manager: the purchasing seat that received the
 * goods does not wave its own mismatch through.
 */
export type HandoffStop = "seat" | "payables-off" | "state" | "order" |
  "no-lines" | "exception-seat" | "no-reason";

/** A finance seat or the General manager (not the purchasing seat). */
export const mayException = (s: Seat): boolean => mayMatch(s) &&
  s.role !== "hr";

/** Does the bill, as matched now, need a reason to be handed over? */
export const needsReason = (p: PurchaseState, i: Invoice,
  pay: World | null): boolean => matchOf(p, i, pay).status === "mismatch";

/** Payables' bill for a handed-off invoice, as Payables holds it now. */
export const payBillOf = (i: Invoice, pay: World | null) =>
  pay === null || i.billId === null ? undefined
    : pay.bills.find((b) => b.id === i.billId);

/** Entered, or handed off and declined by Payables (hand it again). */
export function mayHandAgain(i: Invoice, pay: World | null): boolean {
  if (i.state === "entered") return true;
  return payBillOf(i, pay)?.state === "declined";
}

/** Why the bill may not be handed over now, or null when it may. */
export function handoffStop(p: PurchaseState, i: Invoice,
  pay: World | null, seat: Seat, reason: string): HandoffStop | null {
  if (!mayMatch(seat)) return "seat";
  if (pay === null) return "payables-off";
  if (!mayHandAgain(i, pay)) return "state";
  const o = p.orders.find((x) => x.id === i.orderId);
  if (o === undefined || !mayBillOn(o)) return "order";
  if (i.lines.length === 0) return "no-lines";
  if (needsReason(p, i, pay)) {
    if (!mayException(seat)) return "exception-seat";
    if (!reasonOk(reason)) return "no-reason";
  }
  return null;
}

/**
 * The draft bill Payables is asked to save: one line per invoice line,
 * net at the billed price, VAT worked out by Payables' own rule on the
 * bill's date (a line it cannot work out stays without VAT, for the
 * person in Payables to enter). Account and tax code are the order's.
 */
export function billOfInvoice(o: Order, i: Invoice): BillInput {
  const lines: BillLine[] = i.lines.flatMap((l, k) => {
    const ol = o.lines.find((x) => x.id === l.orderLineId);
    return ol === undefined ? [] : [{ id: `l${k + 1}`,
      description: ol.description, net: purchaseNet(l.qtyMilli, l.unitFils),
      vat: null, account: ol.account, taxCode: ol.taxCode }];
  });
  const w = workOutVat(lines, i.issueDate);
  return { id: "", supplierId: o.supplierId, number: i.supplierRef,
    issueDate: i.issueDate, dueDate: i.dueDate,
    lines: lines.map(({ id, ...rest }) => ({ ...rest,
      vat: w.ok ? w.vat[id] ?? null : null })),
    printedTotal: null, source: "hand", fromDraft: null, fileHash: null };
}
