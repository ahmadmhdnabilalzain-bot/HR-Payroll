import { isValidIsoDate } from "@payroll/engine";
import { isQty } from "./model";
import { planFrom } from "./plan";
import { put, type Host } from "./rules";
import { partOf } from "./world";
import { clean } from "./rules";

export type PlanAction =
  | { type: "mfg-mrp-run"; date: string; horizon: number; by: string }
  | { type: "mfg-plan-make"; id: string; by: string; on: string }
  | { type: "mfg-plan-buy"; id: string; via: "manufacturing" | "purchase";
    by: string; on: string }
  | { type: "mfg-plan-dismiss"; id: string; by: string };

export const PLAN_TYPES = ["mfg-mrp-run", "mfg-plan-make", "mfg-plan-buy",
  "mfg-plan-dismiss"] as const;

export function reducePlan<S extends Host>(s: S, a: PlanAction): S {
  const m = s.mfg;
  switch (a.type) {
    case "mfg-mrp-run": {
      if (!isValidIsoDate(a.date) || !isQty(a.horizon) ||
        a.horizon > 365) return s;
      let res;
      try { res = planFrom(s, m, a.date, a.horizon); } catch { return s; }
      let n = m.next.planned;
      const made = res.planned.map((p) => ({ id: `pln-${n++}`,
        partId: p.partId, kind: p.kind, qty: p.qty, dueDate: p.dueDate,
        releaseDate: p.releaseDate, late: p.late, reason: p.reason,
        state: "open" as const, madeRef: "" }));
      const kept = m.planned.filter((p) => p.state === "converted");
      return put(s, { planned: [...kept, ...made],
        runs: [...m.runs, { id: `run-${m.next.run}`, date: a.date,
          by: a.by, horizon: a.horizon, planned: made.map((p) => p.id),
          shortages: res.shortages }],
        next: { ...m.next, planned: n, run: m.next.run + 1 } });
    }
    case "mfg-plan-make": {
      const p = m.planned.find((x) => x.id === a.id);
      if (p === undefined || p.state !== "open" || p.kind !== "make") {
        return s;
      }
      const n = m.next.order;
      const start = p.releaseDate > p.dueDate ? p.dueDate : p.releaseDate;
      return put(s, { orders: [...m.orders, { id: `mo-${n}`,
        number: `MO-${String(n).padStart(4, "0")}`, partId: p.partId,
        qty: p.qty, bomId: "", routingId: "", state: "draft", start,
        due: p.dueDate, choose: {}, reserved: [], std: { material: 0,
          labour: 0, overhead: 0, subcontract: 0 }, ops: [],
        source: "mrp", plannedId: p.id, note: clean(p.reason, 200),
        releasedOn: "", closed: null, seed: false, by: a.by, on: a.on }],
      planned: m.planned.map((x) => x.id === a.id
        ? { ...x, state: "converted", madeRef: `mo-${n}` } : x),
      next: { ...m.next, order: n + 1 } });
    }
    case "mfg-plan-buy": {
      const p = m.planned.find((x) => x.id === a.id);
      const part = p === undefined ? undefined : partOf(m, p.partId);
      if (p === undefined || part === undefined || p.state !== "open" ||
        p.kind !== "buy") return s;
      const rid = `req-${m.next.req}`;
      return put(s, { reqs: [...m.reqs, { id: rid, partId: p.partId,
        qty: p.qty, needBy: p.dueDate, supplier: part.supplier,
        plannedId: p.id, via: a.via, by: a.by, on: a.on }],
      planned: m.planned.map((x) => x.id === a.id
        ? { ...x, state: "converted", madeRef: rid } : x),
      next: { ...m.next, req: m.next.req + 1 } });
    }
    case "mfg-plan-dismiss": {
      const p = m.planned.find((x) => x.id === a.id);
      if (p === undefined || p.state !== "open") return s;
      return put(s, { planned: m.planned.map((x) => x.id === a.id
        ? { ...x, state: "dismissed" } : x) });
    }
  }
}
