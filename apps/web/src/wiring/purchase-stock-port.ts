import { hrefOf } from "../demo/route";
import type { DemoState } from "../demo/state";
import { supplierOf, world as payWorld } from "../payables/world";
import { receivedBy } from "../purchase/derive";
import type { IncomingLine, PurchasePort, ReqLine } from "../stock/ports";
import { avgCost } from "../stock/rules";
import { itemOf, positionOf, world } from "../stock/world";
import { markerOf, openFor } from "./purchase-stock-reorder";

/**
 * Stock's side of the purchase port, filled in by Purchase (this file
 * is wiring: the only place that knows both modules). Open lines are
 * worked out from the orders and the receipts, nothing is stored. The
 * goods receipt in Purchase already moves the stock, so `receiveHref`
 * is set: Stock then records no receipt of its own (a second one
 * would count the goods twice).
 */
const COST_CENTRE = "CC-110";
const EXPENSE = "6110";

function supplierName(s: DemoState, id: string): string {
  try {
    const sup = supplierOf(payWorld(s.payables), id);
    return sup === undefined ? id : sup.name;
  } catch {
    return id;
  }
}

function incoming(host: unknown): readonly IncomingLine[] {
  const s = host as DemoState;
  if (s.purchase === undefined) return [];
  const w = world(s.stock);
  const out: IncomingLine[] = [];
  for (const o of s.purchase.orders) {
    if (o.state !== "sent") continue;
    const got = receivedBy(s.purchase, o.id);
    for (const l of o.lines) {
      if (l.itemId === null) continue;
      const item = itemOf(w, l.itemId);
      if (item === undefined) continue;
      const qty = Math.floor((l.qtyMilli - (got[l.id] ?? 0)) / 1000);
      if (qty <= 0) continue;
      out.push({ poId: o.id, poNumber: o.number, lineId: l.id,
        itemCode: item.code, supplier: supplierName(s, o.supplierId),
        qty, expected: o.terms.deliveryDate, unitCost: l.unitFils });
    }
  }
  return out;
}

function requisition(host: unknown, lines: readonly ReqLine[], by: string,
  on: string): unknown {
  const s = host as DemoState;
  if (s.purchase === undefined) return null;
  const fresh = lines.filter((l) => !openFor(s, l.code));
  const first = fresh[0];
  if (first === undefined) return null;
  const w = world(s.stock);
  const pos = positionOf(w, first.itemId);
  // One item per requisition, so its note is exactly the item's marker.
  return { type: "pur-req-save", by, on, req: {
    id: "", title: `Reorder ${first.code}: ${first.name}`.slice(0, 200),
    costCentre: COST_CENTRE, neededBy: on, note: markerOf(first.code),
    lines: [{ description: `${first.name} (${first.code})`,
      qtyMilli: first.qty * 1000, estUnitFils: avgCost(pos),
      account: EXPENSE, itemId: first.itemId }] } };
}

export const realPurchasePort: PurchasePort = { id: "purchase",
  present: true, incoming, requisition,
  receiveHref: hrefOf("purchase", "receipts") };
