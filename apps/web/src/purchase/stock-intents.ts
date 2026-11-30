import type { PurchaseSlice } from "./model";
import { stockPort, type StockPort } from "./ports";

/**
 * What a goods receipt asks the stock module to move (contract rule 3:
 * purchase receipt to stock). Derived from the receipts, one intent per
 * received item line, with a stable id, so taking a receipt back
 * removes its intents and a rebuild never doubles one. Stock off, or a
 * line with no known item: no intent (receipt only, no movement). The
 * stock module reads this; Purchase never writes stock.
 */
export interface StockIntent {
  /** "gr:<receiptId>:<orderLineId>". */
  id: string;
  itemId: string;
  qtyMilli: number;
  date: string;
  /** "PO-0003": the order the goods came on. */
  orderNumber: string;
  /** "GRN-0001". */
  receiptNumber: string;
}

export function stockIntentsWith(s: PurchaseSlice, stock: StockPort)
  : StockIntent[] {
  if (!stock.on) return [];
  const p = s.purchase;
  const out: StockIntent[] = [];
  for (const r of p.receipts) {
    const o = p.orders.find((x) => x.id === r.orderId);
    if (o === undefined) continue;
    for (const l of r.lines) {
      const ol = o.lines.find((x) => x.id === l.orderLineId);
      if (ol === undefined || ol.itemId === null || l.qtyMilli <= 0 ||
        !stock.hasItem(ol.itemId)) continue;
      out.push({ id: `gr:${r.id}:${ol.id}`, itemId: ol.itemId,
        qtyMilli: l.qtyMilli, date: r.date, orderNumber: o.number,
        receiptNumber: r.number });
    }
  }
  return out;
}

/** The intents with the stock port as the tenant has it now. */
export const stockIntents = (s: PurchaseSlice): StockIntent[] =>
  stockIntentsWith(s, stockPort());
