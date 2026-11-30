import { isValidIsoDate } from "@payroll/engine";
import type { DemoState } from "../demo/state";
import { isFils, type PayablesSlice, type World } from
  "../payables/model";
import { world } from "../payables/world";
import { mayBuy, mayMatch, seatOfState } from "./access";
import {
  clean,
  MAX_LINES,
  numberOf,
  swap,
  withPurchase,
  type Host,
} from "./helpers";
import { billOfInvoice, handoffStop, needsReason } from "./match-handoff";
import type { Invoice, InvoiceLine, Order, ReceiptLine } from "./model";
import { payablesPort } from "./ports";
import { receivedBy } from "./derive";
import { mayBillOn, mayReceiveOn, receiveCap, undoStop } from
  "./receipt-derive";
import { isQty } from "./receipt-qty";

/**
 * Goods receipt and the bills matched against an order (area 4). Pure:
 * every rule is checked here, never trusted from the screen, and any
 * refusal returns the state unchanged. Receipts are recorded by the
 * purchasing seat; bills are entered, matched and handed to Payables
 * by the finance seat. A handed-over bill is Payables' from then on.
 */
export type GrAction =
  | { type: "pur-gr-receive"; orderId: string; date: string;
    lines: ReceiptLine[]; deliveryNote: string; note: string; by: string;
    on: string }
  | { type: "pur-gr-undo"; id: string; by: string }
  | { type: "pur-inv-save"; id: string; orderId: string;
    supplierRef: string; issueDate: string; dueDate: string;
    lines: InvoiceLine[]; by: string; on: string }
  | { type: "pur-inv-delete"; id: string; by: string }
  | { type: "pur-inv-handoff"; id: string; exceptionReason: string;
    by: string; on: string };

export const GR_TYPES = ["pur-gr-receive", "pur-gr-undo", "pur-inv-save",
  "pur-inv-delete", "pur-inv-handoff"] as const;

/** Payables' world as Purchase sees it: null when Payables is off. */
export function payOf(s: Host): World | null {
  const ps = (s as Partial<PayablesSlice>).payables;
  return payablesPort().available && ps !== undefined ? world(ps) : null;
}

const dateOk = (d: unknown): d is string => typeof d === "string" &&
  isValidIsoDate(d);

/** Lines keyed to the order's own lines, no repeats; zeros dropped. */
function linesOf<L extends { orderLineId: string; qtyMilli: number }>(
  o: Order, ls: unknown, extra: (l: L) => boolean): L[] | null {
  if (!Array.isArray(ls) || ls.length === 0 || ls.length > MAX_LINES) {
    return null;
  }
  const seen = new Set<string>();
  for (const l of ls as L[]) {
    if (typeof l !== "object" || l === null || seen.has(l.orderLineId) ||
      !o.lines.some((x) => x.id === l.orderLineId) || !isQty(l.qtyMilli) ||
      !extra(l)) return null;
    seen.add(l.orderLineId);
  }
  const kept = (ls as L[]).filter((l) => l.qtyMilli > 0);
  return kept.length === 0 ? null : kept;
}

export function reduceGr<S extends Host>(s: S, a: GrAction): S {
  const p = s.purchase;
  const seat = seatOfState(s);
  if (typeof a.by !== "string" || a.by === "") return s;
  switch (a.type) {
    case "pur-gr-receive": {
      const o = p.orders.find((x) => x.id === a.orderId);
      const pay = payOf(s);
      if (!mayBuy(seat) || o === undefined || !mayReceiveOn(p, o, pay) ||
        !dateOk(a.date) || !dateOk(a.on) || a.date > a.on ||
        a.date < o.on) return s;
      const lines = linesOf<ReceiptLine>(o, a.lines, () => true);
      if (lines === null) return s;
      const got = receivedBy(p, o.id);
      const over = lines.some((l) => {
        const ol = o.lines.find((x) => x.id === l.orderLineId)!;
        return (got[l.orderLineId] ?? 0) + l.qtyMilli >
          receiveCap(ol.qtyMilli, p.settings.overReceiptBp);
      });
      if (over) return s;
      const n = p.next.receipt;
      return withPurchase(s, { receipts: [...p.receipts, {
        id: `grn-${n}`, number: numberOf("GRN", n), orderId: o.id,
        date: a.date, lines: lines.map((l) => ({
          orderLineId: l.orderLineId, qtyMilli: l.qtyMilli })),
        deliveryNote: clean(String(a.deliveryNote ?? ""), 80),
        note: clean(String(a.note ?? ""), 300), by: a.by, on: a.on }],
      next: { ...p.next, receipt: n + 1 } });
    }
    case "pur-gr-undo": {
      const r = p.receipts.find((x) => x.id === a.id);
      if (!mayBuy(seat) || r === undefined ||
        undoStop(p, r, a.by, payOf(s)) !== null) return s;
      return withPurchase(s, { receipts: p.receipts.filter((x) =>
        x.id !== a.id) });
    }
    case "pur-inv-save": {
      const o = p.orders.find((x) => x.id === a.orderId);
      if (!mayMatch(seat) || !payablesPort().available ||
        o === undefined || !mayBillOn(o)) return s;
      const base = a.id === "" ? undefined :
        p.invoices.find((x) => x.id === a.id);
      if (a.id !== "" && (base === undefined || base.state !== "entered" ||
        base.by !== a.by || base.orderId !== o.id)) return s;
      const ref = clean(String(a.supplierRef ?? ""), 80);
      if (ref === "" || !dateOk(a.on) || !dateOk(a.issueDate) ||
        !dateOk(a.dueDate) || a.issueDate > a.on ||
        a.dueDate < a.issueDate) return s;
      const lines = linesOf<InvoiceLine>(o, a.lines, (l) =>
        isFils(l.unitFils));
      if (lines === null) return s;
      const sameRef = p.invoices.some((x) => x.id !== a.id &&
        x.supplierRef.toLowerCase() === ref.toLowerCase() &&
        p.orders.find((y) => y.id === x.orderId)?.supplierId ===
          o.supplierId);
      if (sameRef) return s;
      const fields = { supplierRef: ref, issueDate: a.issueDate,
        dueDate: a.dueDate, lines: lines.map((l) => ({
          orderLineId: l.orderLineId, qtyMilli: l.qtyMilli,
          unitFils: l.unitFils })) };
      if (base !== undefined) {
        return withPurchase(s, { invoices: swap(p.invoices, base.id,
          (x) => ({ ...x, ...fields })) });
      }
      const n = p.next.invoice;
      const inv: Invoice = { id: `pi-${n}`, number: numberOf("PI", n),
        orderId: o.id, ...fields, state: "entered", exceptionReason: "",
        billId: null, by: a.by, on: a.on, handedBy: null, handedOn: null };
      return withPurchase(s, { invoices: [...p.invoices, inv],
        next: { ...p.next, invoice: n + 1 } });
    }
    case "pur-inv-delete": {
      const i = p.invoices.find((x) => x.id === a.id);
      if (!mayMatch(seat) || i === undefined || i.state !== "entered" ||
        i.by !== a.by) return s;
      return withPurchase(s, { invoices: p.invoices.filter((x) =>
        x.id !== a.id) });
    }
    case "pur-inv-handoff": {
      const port = payablesPort();
      const i = p.invoices.find((x) => x.id === a.id);
      const pay = payOf(s);
      if (i === undefined || !dateOk(a.on) || !port.available ||
        pay === null) return s;
      const reason = clean(String(a.exceptionReason ?? ""), 300);
      if (handoffStop(p, i, pay, seat, reason) !== null) return s;
      const o = p.orders.find((x) => x.id === i.orderId)!;
      const exception = needsReason(p, i, pay) ? reason : "";
      const r = port.saveBill(s as unknown as DemoState, billOfInvoice(o, i),
        a.by, a.on);
      if (r.billId === null) return s;
      return withPurchase(r.state as unknown as S, {
        invoices: swap(p.invoices, i.id, (x) => ({ ...x,
          state: "handed-off", billId: r.billId, exceptionReason: exception,
          handedBy: a.by, handedOn: a.on })) });
    }
  }
  return s;
}
