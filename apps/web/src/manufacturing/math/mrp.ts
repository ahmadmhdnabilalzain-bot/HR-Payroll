import { EngineError, addDays, daysBetween } from "@payroll/engine";
import {
  liveLines,
  lineNeed,
  lowLevelCodes,
  pickBom,
  type BomDef,
} from "./bom";
import { whole } from "./routing";

export interface MrpPart {
  id: string;
  kind: "make" | "buy";
  leadDays: number;
  /** Orders come in whole multiples of this (at least 1). */
  lotSize: number;
  safety: number;
  onHand: number;
  /** Already promised to open orders: not free to meet new need. */
  reserved: number;
  bomId?: string;
}

export interface Demand { partId: string; qty: number; date: string }
export interface Supply {
  partId: string; qty: number; date: string; ref: string;
}

export interface PlannedOrder {
  partId: string;
  kind: "make" | "buy";
  qty: number;
  dueDate: string;
  releaseDate: string;
  reason: string;
  /** The release day had already passed: the due day cannot be met. */
  late: boolean;
}

export interface Shortage { partId: string; date: string; short: number }

export interface MrpIn {
  asOf: string;
  parts: readonly MrpPart[];
  boms: readonly BomDef[];
  demand: readonly Demand[];
  supply: readonly Supply[];
  horizonDays: number;
  choose?: Record<string, string>;
}

/**
 * Net requirements by day. For each part, lowest level code last: the
 * start balance is free stock less safety; each day adds scheduled
 * receipts and takes away gross need (demand plus what planned parents
 * draw on their release day). A day that would go below zero plans one
 * order, rounded up to the lot size. Open supply is counted first, so
 * need that is already covered is never planned twice.
 */
export function runMrp(i: MrpIn): { planned: PlannedOrder[];
  shortages: Shortage[] } {
  whole(i.horizonDays, "horizonDays");
  const byId = new Map(i.parts.map((p) => [p.id, p]));
  const day = (iso: string): number =>
    Math.max(0, daysBetween(i.asOf, iso));
  const dep = new Map<string, Map<number, Map<string, number>>>();
  const planned: PlannedOrder[] = [];
  const shortages: Shortage[] = [];
  const levels = lowLevelCodes(i.boms, i.parts.map((p) => p.id));
  const order = [...i.parts].sort((a, b) =>
    (levels.get(a.id) ?? 0) - (levels.get(b.id) ?? 0) ||
    a.id.localeCompare(b.id));
  for (const p of order) {
    whole(p.leadDays, "leadDays");
    whole(p.safety, "safety");
    whole(p.onHand, "onHand");
    whole(p.reserved, "reserved");
    if (!Number.isSafeInteger(p.lotSize) || p.lotSize < 1) {
      throw new EngineError("BAD_LOT", "lot size must be at least 1",
        { part: p.id });
    }
    const direct = new Map<number, number>();
    for (const d of i.demand) {
      if (d.partId !== p.id) continue;
      whole(d.qty, "demand qty");
      const k = day(d.date);
      direct.set(k, (direct.get(k) ?? 0) + d.qty);
    }
    const receipts = new Map<number, number>();
    for (const s of i.supply) {
      if (s.partId !== p.id) continue;
      whole(s.qty, "supply qty");
      const k = day(s.date);
      receipts.set(k, (receipts.get(k) ?? 0) + s.qty);
    }
    const mine = dep.get(p.id) ?? new Map<number, Map<string, number>>();
    let bal = p.onHand - p.reserved - p.safety;
    for (let k = 0; k <= i.horizonDays; k++) {
      const kids = mine.get(k);
      const kidQty = kids === undefined ? 0
        : [...kids.values()].reduce((a, b) => a + b, 0);
      bal += (receipts.get(k) ?? 0) - (direct.get(k) ?? 0) - kidQty;
      if (bal >= 0) continue;
      const need = -bal;
      const qty = Math.ceil(need / p.lotSize) * p.lotSize;
      bal += qty;
      const due = addDays(i.asOf, k);
      let release = addDays(due, -p.leadDays);
      const late = daysBetween(i.asOf, release) < 0;
      if (late) {
        release = i.asOf;
        shortages.push({ partId: p.id, date: due, short: need });
      }
      const first = kids === undefined ? undefined
        : [...kids.keys()].sort()[0];
      planned.push({ partId: p.id, kind: p.kind, qty, dueDate: due,
        releaseDate: release, late,
        reason: (direct.get(k) ?? 0) > 0 || first === undefined
          ? "demand" : `parent:${first}` });
      if (p.kind === "make") {
        pushDependents(i, p, qty, day(release), dep, byId);
      }
    }
  }
  planned.sort((a, b) => a.releaseDate.localeCompare(b.releaseDate) ||
    a.partId.localeCompare(b.partId) ||
    a.dueDate.localeCompare(b.dueDate));
  return { planned, shortages };
}

function pushDependents(i: MrpIn, p: MrpPart, qty: number, at: number,
  dep: Map<string, Map<number, Map<string, number>>>,
  byId: Map<string, MrpPart>): void {
  const b = p.bomId === undefined ? pickBom(i.boms, p.id)
    : i.boms.find((x) => x.id === p.bomId) ?? null;
  if (b === null) return;
  for (const l of liveLines(b, i.choose)) {
    if (!byId.has(l.partId)) {
      throw new EngineError("UNKNOWN_PART", `no part ${l.partId}`,
        { part: l.partId });
    }
    const days = dep.get(l.partId) ?? new Map<number, Map<string, number>>();
    const by = days.get(at) ?? new Map<string, number>();
    by.set(p.id, (by.get(p.id) ?? 0) + lineNeed(l, qty));
    days.set(at, by);
    dep.set(l.partId, days);
  }
}
