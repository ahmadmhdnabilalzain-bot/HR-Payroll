import { isValidIsoDate } from "@payroll/engine";
import {
  isCount,
  isFils,
  isQty,
  PART_KINDS,
  type Bom,
  type BomLine,
  type CentreFields,
  type Op,
  type PartFields,
} from "./model";
import { CODE, clean, put, type Host } from "./rules";
import { partOf } from "./world";
import { UNIT_IDS } from "./units";
import { explode, type BomDef } from "./math/bom";

export interface LineInput { partId: string; qty: number;
  scrapBp: number; altGroup: string }

export type MasterAction =
  | { type: "mfg-part-add"; fields: PartFields; opening: number;
    by: string; on: string }
  | { type: "mfg-part-edit"; id: string; fields: PartFields; by: string }
  | { type: "mfg-wc-add"; fields: CentreFields; by: string; on: string }
  | { type: "mfg-wc-edit"; id: string; fields: CentreFields; by: string }
  | { type: "mfg-bom-save"; partId: string; lines: LineInput[];
    note: string; by: string; on: string }
  | { type: "mfg-bom-activate"; id: string; by: string }
  | { type: "mfg-bom-retire"; id: string; by: string }
  | { type: "mfg-routing-save"; partId: string; name: string;
    ops: Op[]; by: string; on: string }
  | { type: "mfg-demand-add"; partId: string; qty: number; date: string;
    source: string; by: string; on: string }
  | { type: "mfg-demand-remove"; id: string; by: string }
  | { type: "mfg-oee-add"; wcId: string; date: string; plannedMin: number;
    downMin: number; idealMinPerUnit: number; units: number; good: number;
    by: string };

export const MASTER_TYPES = ["mfg-part-add", "mfg-part-edit", "mfg-wc-add",
  "mfg-wc-edit", "mfg-bom-save", "mfg-bom-activate", "mfg-bom-retire",
  "mfg-routing-save", "mfg-demand-add", "mfg-demand-remove",
  "mfg-oee-add"] as const;

/** The part fields, cleaned, or null when a rule is broken. */
export function partFields(h: Host, f: PartFields, selfId: string)
  : PartFields | null {
  const code = f.code.trim().toUpperCase();
  if (!CODE.test(code)) return null;
  if (h.mfg.parts.some((p) => p.code === code && p.id !== selfId)) {
    return null;
  }
  const name = clean(f.name, 120);
  if (name === "" || !UNIT_IDS.includes(f.unit)) return null;
  if (!PART_KINDS.includes(f.kind)) return null;
  if (!isFils(f.stdCost) || !isCount(f.leadDays) || f.leadDays > 365 ||
    !isQty(f.lotSize) || !isCount(f.safety)) return null;
  if (f.kind !== "raw" && f.stdCost !== 0) return null;
  return { code, name, nameAr: clean(f.nameAr, 120), unit: f.unit,
    kind: f.kind, stdCost: f.stdCost, leadDays: f.leadDays,
    lotSize: f.lotSize, safety: f.safety,
    stockCode: clean(f.stockCode, 40), supplier: clean(f.supplier, 80) };
}

function centreFields(h: Host, f: CentreFields, selfId: string)
  : CentreFields | null {
  const code = f.code.trim().toUpperCase();
  if (!CODE.test(code)) return null;
  if (h.mfg.centres.some((c) => c.code === code && c.id !== selfId)) {
    return null;
  }
  const name = clean(f.name, 80);
  if (name === "" || !isQty(f.minutesPerDay) || f.minutesPerDay > 1440 ||
    !isFils(f.labourPerHour) || !isFils(f.overheadPerHour)) return null;
  return { code, name, nameAr: clean(f.nameAr, 80),
    minutesPerDay: f.minutesPerDay, labourPerHour: f.labourPerHour,
    overheadPerHour: f.overheadPerHour };
}

/** Lines cleaned; null when a part is unknown, a quantity is not a
 * whole number, the part uses itself, or the BOM would loop. */
export function linesOk(h: Host, partId: string, ls: LineInput[])
  : LineInput[] | null {
  if (ls.length === 0 || ls.length > 60) return null;
  const out: LineInput[] = [];
  for (const l of ls) {
    if (partOf(h.mfg, l.partId) === undefined || l.partId === partId ||
      !isQty(l.qty) || !isCount(l.scrapBp) || l.scrapBp > 5000) return null;
    out.push({ partId: l.partId, qty: l.qty, scrapBp: l.scrapBp,
      altGroup: clean(l.altGroup, 20) });
  }
  return out;
}

function opsOk(h: Host, ops: Op[]): Op[] | null {
  if (ops.length === 0 || ops.length > 30) return null;
  const seen = new Set<number>();
  const out: Op[] = [];
  for (const o of ops) {
    if (!isQty(o.seq) || seen.has(o.seq) || !isCount(o.setupMin) ||
      !isCount(o.runMinPerUnit) || !isFils(o.feePerUnit)) return null;
    seen.add(o.seq);
    const supplier = clean(o.supplier, 80);
    if (supplier === "" && !h.mfg.centres.some((c) => c.id === o.wcId)) {
      return null;
    }
    if (supplier !== "" && o.feePerUnit === 0) return null;
    out.push({ seq: o.seq, wcId: supplier === "" ? o.wcId : "",
      name: clean(o.name, 60), setupMin: o.setupMin,
      runMinPerUnit: o.runMinPerUnit, supplier,
      feePerUnit: supplier === "" ? 0 : o.feePerUnit });
  }
  return out.sort((a, b) => a.seq - b.seq);
}

export function reduceMaster<S extends Host>(s: S, a: MasterAction): S {
  const m = s.mfg;
  switch (a.type) {
    case "mfg-part-add": {
      const f = partFields(s, a.fields, "");
      if (f === null || !isCount(a.opening) || !isValidIsoDate(a.on)) {
        return s;
      }
      return put(s, { parts: [...m.parts, { id: `part-${m.next.part}`,
        ...f, opening: a.opening, by: a.by, on: a.on }],
      next: { ...m.next, part: m.next.part + 1 } });
    }
    case "mfg-part-edit": {
      const p = partOf(m, a.id);
      const f = partFields(s, a.fields, a.id);
      if (p === undefined || f === null) return s;
      // Old journals follow the part's kind: freeze it once it has moved.
      if (f.kind !== p.kind && (m.issues.some((i) => i.partId === p.id) ||
        m.orders.some((o) => o.partId === p.id))) return s;
      return put(s, { parts: m.parts.map((x) => x.id === a.id
        ? { ...x, ...f } : x) });
    }
    case "mfg-wc-add": {
      const f = centreFields(s, a.fields, "");
      if (f === null) return s;
      return put(s, { centres: [...m.centres, { id: `wc-${m.next.centre}`,
        ...f, by: a.by, on: a.on }],
      next: { ...m.next, centre: m.next.centre + 1 } });
    }
    case "mfg-wc-edit": {
      const f = centreFields(s, a.fields, a.id);
      if (f === null || !m.centres.some((c) => c.id === a.id)) return s;
      return put(s, { centres: m.centres.map((c) => c.id === a.id
        ? { ...c, ...f } : c) });
    }
    case "mfg-bom-save": {
      const p = partOf(m, a.partId);
      const ls = linesOk(s, a.partId, a.lines);
      if (p === undefined || p.kind === "raw" || ls === null) return s;
      const version = 1 + m.boms.filter((b) => b.partId === a.partId)
        .reduce((n, b) => Math.max(n, b.version), 0);
      let n = m.next.line;
      const lines: BomLine[] = ls.map((l) => ({ id: `bl-${n++}`, ...l }));
      const bom: Bom = { id: `bom-${m.next.bom}`, partId: a.partId,
        version, status: "draft", note: clean(a.note, 200), lines,
        by: a.by, on: a.on };
      try {
        // Test it as if live: a draft is never walked by the picker.
        const live = { ...bom, status: "active" as const };
        explode([...m.boms.filter((b) => b.partId !== a.partId ||
          b.status !== "active"), live] as BomDef[], a.partId, 1,
          { maxDepth: 12 });
      } catch { return s; }
      return put(s, { boms: [...m.boms, bom],
        next: { ...m.next, bom: m.next.bom + 1, line: n } });
    }
    case "mfg-bom-activate": {
      const b = m.boms.find((x) => x.id === a.id);
      if (b === undefined || b.status === "active") return s;
      try {
        explode([...m.boms.filter((x) => x.partId !== b.partId ||
          x.status !== "active"), { ...b, status: "active" }] as BomDef[],
        b.partId, 1, { maxDepth: 12 });
      } catch { return s; }
      return put(s, { boms: m.boms.map((x) => x.id === a.id
        ? { ...x, status: "active" } : x.partId === b.partId &&
          x.status === "active" ? { ...x, status: "retired" } : x) });
    }
    case "mfg-bom-retire": {
      const b = m.boms.find((x) => x.id === a.id);
      if (b === undefined || b.status === "retired") return s;
      const used = m.orders.some((o) => o.bomId === a.id &&
        (o.state === "released" || o.state === "inprogress"));
      if (used) return s;
      return put(s, { boms: m.boms.map((x) => x.id === a.id
        ? { ...x, status: "retired" } : x) });
    }
    case "mfg-routing-save": {
      const p = partOf(m, a.partId);
      const ops = opsOk(s, a.ops);
      const name = clean(a.name, 80);
      if (p === undefined || p.kind === "raw" || ops === null ||
        name === "") return s;
      const old = m.routings.find((r) => r.partId === a.partId);
      // Live orders read the routing by step number: leave it alone.
      if (m.orders.some((o) => o.partId === a.partId &&
        (o.state === "released" || o.state === "inprogress"))) return s;
      const r = { id: old?.id ?? `rt-${m.next.routing}`,
        partId: a.partId, name, ops, by: a.by, on: a.on };
      return put(s, { routings: old === undefined ? [...m.routings, r]
        : m.routings.map((x) => x.id === old.id ? r : x),
      next: old === undefined ? { ...m.next, routing: m.next.routing + 1 }
        : m.next });
    }
    case "mfg-demand-add": {
      if (partOf(m, a.partId)?.kind === undefined ||
        partOf(m, a.partId)?.kind === "raw" || !isQty(a.qty) ||
        !isValidIsoDate(a.date)) return s;
      const source = clean(a.source, 80);
      return put(s, { demand: [...m.demand, { id: `dem-${m.next.demand}`,
        partId: a.partId, qty: a.qty, date: a.date,
        source: source === "" ? "Entered by hand" : source, by: a.by,
        on: a.on }], next: { ...m.next, demand: m.next.demand + 1 } });
    }
    case "mfg-demand-remove":
      return m.demand.some((d) => d.id === a.id)
        ? put(s, { demand: m.demand.filter((d) => d.id !== a.id) }) : s;
    case "mfg-oee-add": {
      if (!m.centres.some((c) => c.id === a.wcId) ||
        !isValidIsoDate(a.date) || !isQty(a.plannedMin) ||
        !isCount(a.downMin) || a.downMin > a.plannedMin ||
        !isQty(a.idealMinPerUnit) || !isCount(a.units) ||
        !isCount(a.good) || a.good > a.units) return s;
      return put(s, { oee: [...m.oee, { id: `oee-${m.next.oee}`,
        wcId: a.wcId, date: a.date, plannedMin: a.plannedMin,
        downMin: a.downMin, idealMinPerUnit: a.idealMinPerUnit,
        units: a.units, good: a.good, by: a.by }],
      next: { ...m.next, oee: m.next.oee + 1 } });
    }
  }
}
