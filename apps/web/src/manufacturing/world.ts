import { EngineError } from "@payroll/engine";
import type { Bom, Centre, MfgState, Order, Part, Routing, Unit4 } from
  "./model";
import { liveLines, lineNeed, pickBom, type BomDef } from "./math/bom";
import { mulDiv } from "./math/routing";
import { routingCost } from "./math/routing";
import { unitCostOf } from "./math/costing";

/** Reads over the manufacturing state: no writes, no screen. */
export const partOf = (m: MfgState, id: string): Part | undefined =>
  m.parts.find((p) => p.id === id);
export const centreOf = (m: MfgState, id: string): Centre | undefined =>
  m.centres.find((c) => c.id === id);
export const bomOf = (m: MfgState, id: string): Bom | undefined =>
  m.boms.find((b) => b.id === id);
export const orderOf = (m: MfgState, id: string): Order | undefined =>
  m.orders.find((o) => o.id === id);
export const routingFor = (m: MfgState, partId: string)
  : Routing | undefined => m.routings.find((r) => r.partId === partId);

/** The active BOM of a part, or null. */
export const activeBom = (m: MfgState, partId: string): Bom | null =>
  pickBom(m.boms as readonly BomDef[], partId) as Bom | null;

export const isMade = (p: Part): boolean => p.kind !== "raw";

/** Units on hand: opening, plus finished goods received, less issues
 * (a return is a negative issue). */
export function onHand(m: MfgState, partId: string): number {
  const p = partOf(m, partId);
  if (p === undefined) return 0;
  const made = new Set(m.orders.filter((o) => o.partId === partId)
    .map((o) => o.id));
  const got = m.receipts.filter((r) => made.has(r.orderId))
    .reduce((n, r) => n + r.qty, 0);
  const out = m.issues.filter((i) => i.partId === partId)
    .reduce((n, i) => n + i.qty, 0);
  return p.opening + got - out;
}

const open = (o: Order): boolean => o.state === "released" ||
  o.state === "inprogress";

/** Units held for open orders and not yet issued to them. */
export function reservedQty(m: MfgState, partId: string): number {
  let n = 0;
  for (const o of m.orders) {
    if (!open(o)) continue;
    const r = o.reserved.find((x) => x.partId === partId);
    if (r === undefined) continue;
    const issued = m.issues.filter((i) => i.orderId === o.id &&
      i.partId === partId).reduce((t, i) => t + i.qty, 0);
    n += Math.max(0, r.qty - issued);
  }
  return n;
}

export const freeQty = (m: MfgState, partId: string): number =>
  Math.max(0, onHand(m, partId) - reservedQty(m, partId));

export const issuedQty = (m: MfgState, orderId: string, partId: string)
  : number => m.issues.filter((i) => i.orderId === orderId &&
  i.partId === partId).reduce((n, i) => n + i.qty, 0);

export const goodQty = (m: MfgState, orderId: string): number =>
  m.receipts.filter((r) => r.orderId === orderId)
    .reduce((n, r) => n + r.qty, 0);

export const scrapQty = (m: MfgState, orderId: string): number =>
  m.scraps.filter((s) => s.orderId === orderId && s.kind === "scrap")
    .reduce((n, s) => n + s.qty, 0);

/** What the order's components need, by part, scrap allowance in. */
export function needsOf(m: MfgState, partId: string, qty: number,
  choose: Record<string, string>): { partId: string; qty: number }[] {
  const b = activeBom(m, partId);
  if (b === null) return [];
  return liveLines(b as BomDef, choose).map((l) => ({ partId: l.partId,
    qty: lineNeed(l, qty) }));
}

/** Standard cost per unit of every part, by kind, from the BOMs and
 * routings: a bought part is its standard cost, a made part is its
 * components at their standard plus the routing at standard rates for
 * one lot. Memoised; a cycle is an error naming the part. */
export function standards(m: MfgState, choose: Record<string, string> = {},
  only?: string): Map<string, Unit4> {
  const memo = new Map<string, Unit4>();
  const walk = (id: string, path: string[]): Unit4 => {
    const hit = memo.get(id);
    if (hit !== undefined) return hit;
    const p = partOf(m, id);
    if (p === undefined) throw new EngineError("NO_PART", `no part ${id}`);
    if (path.includes(id)) throw new EngineError("BOM_CYCLE",
      `cycle: ${[...path, id].join(" > ")}`);
    let out: Unit4 = { material: p.stdCost, labour: 0, overhead: 0,
      subcontract: 0 };
    const b = isMade(p) ? activeBom(m, id) : null;
    if (b !== null) {
      let material = 0;
      for (const l of liveLines(b as BomDef, choose)) {
        const c = walk(l.partId, [...path, id]);
        const per = c.material + c.labour + c.overhead + c.subcontract;
        material += mulDiv(l.qty * (10000 + l.scrapBp), per, 10000);
      }
      const rt = routingFor(m, id);
      const lot = Math.max(1, p.lotSize);
      const rc = rt === undefined ? { labour: 0, overhead: 0,
        subcontract: 0 } : routingCost(rt.ops, lot, (wc) => {
        const c = centreOf(m, wc);
        return { labourPerHour: c?.labourPerHour ?? 0,
          overheadPerHour: c?.overheadPerHour ?? 0 };
      });
      out = { material, labour: unitCostOf(rc.labour, lot),
        overhead: unitCostOf(rc.overhead, lot),
        subcontract: unitCostOf(rc.subcontract, lot) };
    }
    memo.set(id, out);
    return out;
  };
  if (only !== undefined) walk(only, []);
  else for (const p of m.parts) walk(p.id, []);
  return memo;
}

export const total4 = (u: Unit4): number => u.material + u.labour +
  u.overhead + u.subcontract;

/** Standard unit cost of one part (all four heads). */
export const stdUnit = (m: MfgState, partId: string): number => {
  const u = standards(m).get(partId);
  return u === undefined ? 0 : total4(u);
};

/** Actual cost heads of an order so far, fils. */
export function actualOf(m: MfgState, orderId: string): Unit4 {
  const material = m.issues.filter((i) => i.orderId === orderId)
    .reduce((n, i) => n + i.value, 0);
  const logs = m.opLogs.filter((l) => l.orderId === orderId);
  return { material,
    labour: logs.reduce((n, l) => n + l.labour, 0),
    overhead: logs.reduce((n, l) => n + l.overhead, 0),
    subcontract: logs.reduce((n, l) => n + l.fee, 0) };
}
