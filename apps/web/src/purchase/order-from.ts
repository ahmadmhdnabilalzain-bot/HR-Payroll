import type { PurchaseState } from "./model";
import type { OrderInput } from "./reduce-po";

/** Where a new order begins: a requisition or an awarded quote. */
export interface Prefill {
  kind: "req" | "rfq";
  /** The number shown ("REQ-0003", "RFQ-0002"). */
  number: string;
  input: OrderInput;
}

/**
 * A new order's starting values from `req:<id>` (a signed-off
 * requisition: its lines with their estimates, no supplier chosen) or
 * `rfq:<id>` (an awarded quote: the supplier it went to and its quoted
 * prices). The cost centre and the delivery date (the requisition's
 * "needed by") come along, and the order records where it began. Null
 * when the source is unknown or not ready to order from.
 */
export function prefillOf(p: PurchaseState, from: string): Prefill | null {
  const [kind, id] = from.split(":");
  if (kind === "req") {
    const r = p.requisitions.find((x) => x.id === id);
    if (r === undefined || r.state !== "signed-off") return null;
    return { kind, number: r.number, input: { id: "", supplierId: "",
      costCentre: r.costCentre, reqId: r.id, rfqId: null,
      lines: r.lines.map((l) => ({ id: "", description: l.description,
        qtyMilli: l.qtyMilli, unitFils: l.estUnitFils, taxCode: "SR",
        account: l.account, itemId: l.itemId })),
      terms: { payDays: 30, deliveryDate: r.neededBy, deliverTo: "",
        notes: "" } } };
  }
  if (kind === "rfq") {
    const q = p.rfqs.find((x) => x.id === id);
    if (q === undefined || q.state !== "awarded" || q.awardedTo === null) {
      return null;
    }
    const quote = q.quotes.find((x) => x.supplierId === q.awardedTo);
    const req = q.reqId === null ? undefined
      : p.requisitions.find((x) => x.id === q.reqId);
    const reqOk = req !== undefined && req.state === "signed-off";
    return { kind, number: q.number, input: { id: "",
      supplierId: q.awardedTo, costCentre: q.costCentre,
      reqId: reqOk ? req.id : null, rfqId: q.id,
      lines: q.lines.map((l) => ({ id: "", description: l.description,
        qtyMilli: l.qtyMilli,
        unitFils: quote?.prices[l.id] ?? l.estUnitFils, taxCode: "SR",
        account: l.account, itemId: l.itemId })),
      terms: { payDays: 30, deliveryDate: reqOk ? req.neededBy : "",
        deliverTo: "", notes: "" } } };
  }
  return null;
}
