import { isValidIsoDate } from "@payroll/engine";
import { isQty, type Order } from "./model";
import { clean, put, whyDate, type Host } from "./rules";
import { variance } from "./math/costing";
import { liveLines } from "./math/bom";
import type { BomDef } from "./math/bom";
import { actualOf, activeBom, goodQty, isMade, issuedQty, needsOf, orderOf,
  partOf, routingFor, scrapQty, standards } from "./world";

export type OrderAction =
  | { type: "mfg-mo-add"; partId: string; qty: number; start: string;
    due: string; note: string; source?: "manual" | "mrp";
    plannedId?: string; by: string; on: string }
  | { type: "mfg-mo-edit"; id: string; qty: number; start: string;
    due: string; note: string; by: string }
  | { type: "mfg-mo-release"; id: string; choose: Record<string, string>;
    date: string; by: string }
  | { type: "mfg-mo-unrelease"; id: string; by: string }
  | { type: "mfg-mo-cancel"; id: string; by: string }
  | { type: "mfg-mo-close"; id: string; date: string; by: string }
  | { type: "mfg-mo-reopen"; id: string; by: string };

export const ORDER_TYPES = ["mfg-mo-add", "mfg-mo-edit", "mfg-mo-release",
  "mfg-mo-unrelease", "mfg-mo-cancel", "mfg-mo-close",
  "mfg-mo-reopen"] as const;

const touched = (h: Host, id: string): boolean =>
  h.mfg.issues.some((i) => i.orderId === id) ||
  h.mfg.opLogs.some((l) => l.orderId === id) ||
  h.mfg.receipts.some((r) => r.orderId === id) ||
  h.mfg.scraps.some((x) => x.orderId === id);

const swap = <S extends Host>(s: S, id: string, f: (o: Order) => Order): S =>
  put(s, { orders: s.mfg.orders.map((o) => o.id === id ? f(o) : o) });

export function reduceOrder<S extends Host>(s: S, a: OrderAction): S {
  const m = s.mfg;
  switch (a.type) {
    case "mfg-mo-add": {
      const p = partOf(m, a.partId);
      if (p === undefined || !isMade(p) || !isQty(a.qty) ||
        !isValidIsoDate(a.start) || !isValidIsoDate(a.due) ||
        a.start > a.due) return s;
      const n = m.next.order;
      const o: Order = { id: `mo-${n}`,
        number: `MO-${String(n).padStart(4, "0")}`, partId: a.partId,
        qty: a.qty, bomId: "", routingId: "", state: "draft",
        start: a.start, due: a.due, choose: {}, reserved: [],
        std: { material: 0, labour: 0, overhead: 0, subcontract: 0 },
        ops: [], source: a.source ?? "manual", plannedId: a.plannedId ?? "",
        note: clean(a.note, 200), releasedOn: "", closed: null,
        seed: false, by: a.by, on: a.on };
      return put(s, { orders: [...m.orders, o],
        next: { ...m.next, order: n + 1 } });
    }
    case "mfg-mo-edit": {
      const o = orderOf(m, a.id);
      if (o === undefined || o.state !== "draft" || !isQty(a.qty) ||
        !isValidIsoDate(a.start) || !isValidIsoDate(a.due) ||
        a.start > a.due) return s;
      return swap(s, a.id, (x) => ({ ...x, qty: a.qty, start: a.start,
        due: a.due, note: clean(a.note, 200) }));
    }
    case "mfg-mo-release": {
      const o = orderOf(m, a.id);
      if (o === undefined || o.state !== "draft" ||
        whyDate(s.ledgerLog, a.date) !== null) return s;
      const b = activeBom(m, o.partId);
      if (b === null) return s;
      // A choice must name a real alternative of its group.
      for (const [g, pid] of Object.entries(a.choose)) {
        if (!b.lines.some((l) => l.altGroup === g && l.partId === pid)) {
          return s;
        }
      }
      let std;
      try { std = standards(m, a.choose, o.partId).get(o.partId); }
      catch { return s; }
      if (std === undefined) return s;
      const rt = routingFor(m, o.partId);
      return swap(s, a.id, (x) => ({ ...x, bomId: b.id,
        routingId: rt?.id ?? "", choose: a.choose, state: "released",
        reserved: needsOf(m, o.partId, o.qty, a.choose), std,
        ops: (rt?.ops ?? []).map((p) => ({ seq: p.seq, state: "todo",
          minutes: 0, sentOn: "", backOn: "" })), releasedOn: a.date }));
    }
    case "mfg-mo-unrelease": {
      const o = orderOf(m, a.id);
      if (o === undefined || o.state !== "released" || touched(s, a.id)) {
        return s;
      }
      return swap(s, a.id, (x) => ({ ...x, state: "draft", bomId: "",
        routingId: "", choose: {}, reserved: [], ops: [], releasedOn: "",
        std: { material: 0, labour: 0, overhead: 0, subcontract: 0 } }));
    }
    case "mfg-mo-cancel": {
      const o = orderOf(m, a.id);
      if (o === undefined || (o.state !== "draft" &&
        o.state !== "released") || touched(s, a.id)) return s;
      return swap(s, a.id, (x) => ({ ...x, state: "cancelled",
        reserved: [] }));
    }
    case "mfg-mo-close": {
      const o = orderOf(m, a.id);
      if (o === undefined || o.state !== "inprogress" ||
        whyDate(s.ledgerLog, a.date) !== null) return s;
      const good = goodQty(m, a.id);
      if (good < 1 || o.ops.some((p) => p.state !== "done")) return s;
      // The variance may not land before the cost it relieves.
      const last = [...m.issues, ...m.opLogs, ...m.receipts]
        .filter((x) => x.orderId === a.id)
        .reduce((d, x) => x.date > d ? x.date : d, "");
      if (a.date < last) return s;
      const act = actualOf(m, a.id);
      const v = variance({ goodQty: good, stdPerUnit: o.std, actual: act,
        scrapQty: scrapQty(m, a.id) });
      return swap(s, a.id, (x) => ({ ...x, state: "done", closed: {
        date: a.date, by: a.by, total: v.total,
        materialUsage: v.materialUsage + v.scrapLoss,
        conversion: v.conversion, subcontract: v.subcontract } }));
    }
    case "mfg-mo-reopen": {
      const o = orderOf(m, a.id);
      if (o === undefined || o.state !== "done" || o.seed ||
        o.closed === null ||
        whyDate(s.ledgerLog, o.closed.date) !== null) return s;
      return swap(s, a.id, (x) => ({ ...x, state: "inprogress",
        closed: null }));
    }
  }
}

/** Material still to issue to an order, by part (for the screens). */
export function toIssue(m: Host["mfg"], o: Order)
  : { partId: string; qty: number }[] {
  return o.reserved.map((r) => ({ partId: r.partId,
    qty: Math.max(0, r.qty - issuedQty(m, o.id, r.partId)) }));
}

/** The lines that count for an order's choice (screens). */
export const liveOf = (b: BomDef, choose: Record<string, string>) =>
  liveLines(b, choose);
