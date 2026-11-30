import { compareQuotes, type QuoteComparison } from "@payroll/engine";
import { mayBuy, seatOfState } from "./access";
import { clean, numberOf, reasonOk, swap, withPurchase, type Host }
  from "./helpers";
import {
  centreOk,
  dateOk,
  daysOk,
  knownSuppliers,
  linesOk,
  TITLE_MAX,
  unitOk,
  type LineInput,
} from "./lines-req";
import type { Fils, PurchaseState, Quote, Rfq } from "./model";

/**
 * Requests for quotation (area 2). The purchasing officer invites
 * suppliers from Payables' master, records each one's quote, compares
 * them (engine `compareQuotes`) and awards one; a quote that is not the
 * cheapest complete valid one needs a reason. The award can be taken
 * back by the person who made it until an order is made from it; an
 * open RFQ can be cancelled with a reason (kept in `awardReason`, the
 * reason of the decision that closed it).
 */
export interface RfqInput {
  /** "" for a new RFQ. */
  id: string;
  /** The signed-off requisition it copies; null: from scratch. */
  reqId: string | null;
  title: string;
  costCentre: string;
  lines: LineInput[];
  supplierIds: string[];
}

export interface QuoteInput {
  supplierId: string;
  leadDays: number;
  validUntil: string;
  prices: Record<string, Fils | null>;
  note: string;
}

export type RfqAction =
  | { type: "pur-rfq-save"; rfq: RfqInput; by: string; on: string }
  | { type: "pur-rfq-quote"; id: string; quote: QuoteInput; by: string;
    on: string }
  | { type: "pur-rfq-award"; id: string; supplierId: string;
    reason: string; by: string; on: string }
  | { type: "pur-rfq-unaward"; id: string; by: string }
  | { type: "pur-rfq-cancel"; id: string; reason: string; by: string;
    on: string };

export const RFQ_TYPES = ["pur-rfq-save", "pur-rfq-quote", "pur-rfq-award",
  "pur-rfq-unaward", "pur-rfq-cancel"] as const;

export const MAX_SUPPLIERS = 30;

/** The comparison of an RFQ's quotes on a date (the engine's). */
export const comparisonOf = (r: Rfq, asOf: string): QuoteComparison =>
  compareQuotes(r.lines.map((l) => ({ id: l.id, qtyMilli: l.qtyMilli })),
    r.quotes.map((q) => ({ supplierId: q.supplierId, leadDays: q.leadDays,
      validUntil: q.validUntil, prices: q.prices })), asOf);

/** Is there an order that stands on this RFQ? */
export const rfqOrdered = (p: PurchaseState, id: string): boolean =>
  p.orders.some((o) => o.rfqId === id && o.state !== "cancelled");

/** The RFQ that stands on a requisition (open or awarded), if any. */
export const rfqOfReq = (p: PurchaseState, reqId: string):
  Rfq | undefined => p.rfqs.find((x) => x.reqId === reqId &&
  x.state !== "cancelled");

function suppliersOk(s: Host, ids: readonly string[]): string[] | null {
  if (!Array.isArray(ids)) return null;
  const known = knownSuppliers(s);
  const out = [...new Set(ids)];
  return out.length === 0 || out.length > MAX_SUPPLIERS ||
    out.some((x) => !known.has(x)) ? null : out;
}

function saveRfq<S extends Host>(s: S, a: Extract<RfqAction,
  { type: "pur-rfq-save" }>): S {
  const p = s.purchase;
  const i = a.rfq;
  const sups = suppliersOk(s, i.supplierIds);
  if (sups === null) return s;
  const title = clean(String(i.title ?? ""), TITLE_MAX);
  if (i.id !== "") {
    const r = p.rfqs.find((x) => x.id === i.id);
    if (r === undefined || r.state !== "open" || title === "" ||
      r.quotes.some((q) => !sups.includes(q.supplierId))) return s;
    const fresh = r.reqId === null && r.quotes.length === 0;
    const lines = fresh ? linesOk(i.lines, p.next.line) : r.lines;
    if (lines === null || (fresh && !centreOk(i.costCentre))) return s;
    return withPurchase(s, { rfqs: swap(p.rfqs, r.id, (x) => ({ ...x,
      title, supplierIds: sups, lines,
      costCentre: fresh ? i.costCentre : x.costCentre })),
    next: { ...p.next, line: p.next.line + (fresh ? lines.length : 0) } });
  }
  let base: Pick<Rfq, "lines" | "costCentre" | "title">;
  let used = 0;
  if (i.reqId !== null) {
    const req = p.requisitions.find((x) => x.id === i.reqId);
    if (req === undefined || req.state !== "signed-off" ||
      rfqOfReq(p, req.id) !== undefined || p.orders.some((o) =>
      o.reqId === req.id && o.state !== "cancelled")) return s;
    base = { lines: req.lines.map((l, k) => ({ ...l,
      id: `ln-${p.next.line + k}` })), costCentre: req.costCentre,
    title: title === "" ? req.title : title };
    used = req.lines.length;
  } else {
    const lines = linesOk(i.lines, p.next.line);
    if (lines === null || title === "" || !centreOk(i.costCentre)) {
      return s;
    }
    base = { lines, costCentre: i.costCentre, title };
    used = lines.length;
  }
  const r: Rfq = { id: `rfq-${p.next.rfq}`,
    number: numberOf("RFQ", p.next.rfq), reqId: i.reqId, ...base,
    supplierIds: sups, quotes: [], state: "open", awardedTo: null,
    awardReason: "", by: a.by, on: a.on, decidedBy: null,
    decidedOn: null };
  return withPurchase(s, { rfqs: [...p.rfqs, r], next: { ...p.next,
    rfq: p.next.rfq + 1, line: p.next.line + used } });
}

function quoteOk(r: Rfq, q: QuoteInput, by: string, on: string):
  Quote | null {
  if (!r.supplierIds.includes(q.supplierId) || !daysOk(q.leadDays) ||
    !dateOk(q.validUntil) || q.prices === null ||
    typeof q.prices !== "object") return null;
  const ids = new Set(r.lines.map((l) => l.id));
  const keys = Object.keys(q.prices);
  if (keys.some((k) => !ids.has(k))) return null;
  const prices: Record<string, Fils | null> = {};
  for (const l of r.lines) {
    const v = q.prices[l.id];
    if (v !== null && v !== undefined && !unitOk(v)) return null;
    prices[l.id] = v ?? null;
  }
  if (Object.values(prices).every((v) => v === null)) return null;
  return { supplierId: q.supplierId, leadDays: q.leadDays,
    validUntil: q.validUntil, prices, note: clean(String(q.note ?? ""),
      300), by, on };
}

export function reduceRfq<S extends Host>(s: S, a: RfqAction): S {
  const p = s.purchase;
  if (!mayBuy(seatOfState(s)) || typeof a.by !== "string" ||
    a.by === "") return s;
  if ("on" in a && !dateOk(a.on)) return s;
  if (a.type === "pur-rfq-save") return saveRfq(s, a);
  const r = p.rfqs.find((x) => x.id === a.id);
  if (r === undefined) return s;
  const put = (f: (x: Rfq) => Rfq): S =>
    withPurchase(s, { rfqs: swap(p.rfqs, r.id, f) });
  switch (a.type) {
    case "pur-rfq-quote": {
      if (r.state !== "open" ||
        !knownSuppliers(s).has(a.quote.supplierId)) return s;
      const q = quoteOk(r, a.quote, a.by, a.on);
      if (q === null) return s;
      return put((x) => ({ ...x, quotes: [...x.quotes.filter((y) =>
        y.supplierId !== q.supplierId), q] }));
    }
    case "pur-rfq-award": {
      if (r.state !== "open") return s;
      const c = comparisonOf(r, a.on);
      const q = c.quotes.find((x) => x.supplierId === a.supplierId);
      if (q === undefined || !q.complete || q.expired) return s;
      if (q.rank !== 1 && !reasonOk(a.reason)) return s;
      return put((x) => ({ ...x, state: "awarded",
        awardedTo: a.supplierId,
        awardReason: clean(String(a.reason ?? ""), 300),
        decidedBy: a.by, decidedOn: a.on }));
    }
    case "pur-rfq-unaward":
      if (r.state !== "awarded" || r.decidedBy !== a.by ||
        rfqOrdered(p, r.id)) return s;
      return put((x) => ({ ...x, state: "open", awardedTo: null,
        awardReason: "", decidedBy: null, decidedOn: null }));
    case "pur-rfq-cancel":
      if (r.state !== "open" || !reasonOk(a.reason)) return s;
      return put((x) => ({ ...x, state: "cancelled",
        awardReason: clean(a.reason, 300), decidedBy: a.by,
        decidedOn: a.on }));
  }
  return s;
}
