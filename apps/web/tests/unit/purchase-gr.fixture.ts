import { INITIAL, type DemoState, type Role } from "../../src/demo/state";
import type { GrantId } from "../../src/nav/seats";
import type { Bill } from "../../src/payables/model";
import {
  PURCHASE_EMPTY, type Order, type OrderLine,
} from "../../src/purchase/model";
import type { GrAction } from "../../src/purchase/reduce-gr";
import { reducePurchase } from "../../src/purchase/state";

/** Shared rows for the area 4 tests (receipts, bills, ports, postings). */
export const A = "emp-028";
export const B = "emp-001";
export const C = "emp-002";
export const TODAY = "2026-11-30";

export const line = (id: string, over: Partial<OrderLine> = {})
  : OrderLine => ({ id, description: `Line ${id}`, qtyMilli: 10_000,
  unitFils: 350_000, taxCode: "SR", account: "6110", itemId: null,
  ...over });

export const order = (over: Partial<Order> = {}): Order => ({
  id: "po-1", number: "PO-0003", version: 1, supplierId: "sup-s1",
  reqId: null, rfqId: null, costCentre: "*",
  lines: [line("ol-1"), line("ol-2", { description: "Docking stations",
    qtyMilli: 999, unitFils: 1, itemId: "itm-1" })],
  terms: { payDays: 30, deliveryDate: "2026-11-20", deliverTo: "HQ",
    notes: "" },
  state: "sent", route: [], signs: [], versions: [], by: A,
  on: "2026-11-01", submittedBy: A, sentOn: "2026-11-02", closedOn: null,
  closeReason: "", ...over });

/** The demo state on a seat, with the given orders. */
export function start(orders: Order[] = [order()], role: Role = "hr",
  grants: GrantId[] = []): DemoState {
  return { ...INITIAL, role, seatGrants: grants, readOnly: false,
    purchase: { ...PURCHASE_EMPTY, orders } };
}

export const as = (s: DemoState, role: Role, grants: GrantId[] = [])
  : DemoState => ({ ...s, role, seatGrants: grants });

export const act = (s: DemoState, ...as: GrAction[]): DemoState =>
  as.reduce((x, a) => reducePurchase(x, a), s);

export const receive = (lines: [string, number][], over: Partial<
  Extract<GrAction, { type: "pur-gr-receive" }>> = {}): GrAction => ({
  type: "pur-gr-receive", orderId: "po-1", date: "2026-11-25",
  lines: lines.map(([orderLineId, qtyMilli]) => ({ orderLineId, qtyMilli })),
  deliveryNote: "DN-77", note: "", by: A, on: TODAY, ...over });

export const bill = (lines: [string, number, number][], over: Partial<
  Extract<GrAction, { type: "pur-inv-save" }>> = {}): GrAction => ({
  type: "pur-inv-save", id: "", orderId: "po-1", supplierRef: "INV-9001",
  issueDate: "2026-11-26", dueDate: "2026-12-26",
  lines: lines.map(([orderLineId, qtyMilli, unitFils]) => ({ orderLineId,
    qtyMilli, unitFils })), by: A, on: TODAY, ...over });

export const handoff = (id: string, over: Partial<
  Extract<GrAction, { type: "pur-inv-handoff" }>> = {}): GrAction => ({
  type: "pur-inv-handoff", id, exceptionReason: "", by: A, on: TODAY,
  ...over });

/** Payables decides a bill (as the test needs it), with a date. */
export function setBill(s: DemoState, id: string, state: Bill["state"],
  on = "2026-11-28"): DemoState {
  return { ...s, payables: { ...s.payables, bills: s.payables.bills.map(
    (b) => b.id === id ? { ...b, state, decidedBy: B, decidedOn: on }
      : b) } };
}
