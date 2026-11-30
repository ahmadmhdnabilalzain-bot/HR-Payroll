import { EngineError } from "@payroll/engine";
import { mulDiv, whole } from "./routing";

export interface BomLine {
  id: string;
  partId: string;
  /** Units of this component for one unit of the parent. */
  qty: number;
  /** Expected loss in basis points (500 = 5%), added to the need. */
  scrapBp: number;
  /** Lines sharing a non-empty group are alternatives of one need;
   * the first in the array is the primary. */
  altGroup: string;
}

export interface BomDef {
  id: string;
  partId: string;
  version: number;
  status: "draft" | "active" | "retired";
  lines: BomLine[];
}

export interface Need {
  partId: string;
  qty: number;
  /** 1 for a direct component of the exploded part. */
  level: number;
  parentId: string;
}

export interface ExplodeOpts {
  /** altGroup -> the partId chosen instead of the primary. */
  choose?: Record<string, string>;
  maxDepth?: number;
}

/** The highest-version active BOM of a part (up to `upTo` if given). */
export function pickBom(boms: readonly BomDef[], partId: string,
  upTo?: number): BomDef | null {
  let best: BomDef | null = null;
  for (const b of boms) {
    if (b.partId !== partId || b.status !== "active") continue;
    if (upTo !== undefined && b.version > upTo) continue;
    if (best === null || b.version > best.version) best = b;
  }
  return best;
}

/** The lines that count: one per alternative group, the chosen one. */
export function liveLines(b: BomDef, choose: Record<string, string> = {})
  : BomLine[] {
  const out: BomLine[] = [];
  const seen = new Set<string>();
  for (const l of b.lines) {
    if (l.altGroup === "") { out.push(l); continue; }
    if (seen.has(l.altGroup)) continue;
    seen.add(l.altGroup);
    const want = choose[l.altGroup];
    const in_ = b.lines.filter((x) => x.altGroup === l.altGroup);
    out.push(in_.find((x) => x.partId === want) ?? l);
  }
  return out;
}

/** What `parentQty` units of the parent need of one line, scrap in. */
export function lineNeed(l: BomLine, parentQty: number): number {
  whole(l.qty, "qty");
  whole(l.scrapBp, "scrapBp");
  whole(parentQty, "parentQty");
  const num = parentQty * l.qty * (10000 + l.scrapBp);
  if (!Number.isSafeInteger(num)) {
    throw new EngineError("TOO_BIG", "requirement is too large");
  }
  // Ceil: a part cannot be bought or cut in fractions of a unit.
  return Math.ceil(num / 10000);
}

/** Every level of components for `qty` units, in walking order. */
export function explode(boms: readonly BomDef[], partId: string,
  qty: number, opts: ExplodeOpts = {}): Need[] {
  const max = opts.maxDepth ?? 12;
  const out: Need[] = [];
  const walk = (id: string, q: number, level: number, path: string[])
    : void => {
    const b = pickBom(boms, id);
    if (b === null) return;
    if (level > max) {
      throw new EngineError("BOM_DEPTH", `deeper than ${max} levels`,
        { path: path.join(">") });
    }
    for (const l of liveLines(b, opts.choose)) {
      if (path.includes(l.partId)) {
        throw new EngineError("BOM_CYCLE",
          `cycle: ${[...path, l.partId].join(" > ")}`,
          { path: [...path, l.partId].join(">") });
      }
      const n = lineNeed(l, q);
      out.push({ partId: l.partId, qty: n, level, parentId: id });
      walk(l.partId, n, level + 1, [...path, l.partId]);
    }
  };
  walk(partId, whole(qty, "qty"), 1, [partId]);
  return out;
}

/** Totals of the bought parts: those that make nothing in `rows`. */
export function leafTotals(rows: readonly Need[]): Map<string, number> {
  const parents = new Set(rows.map((r) => r.parentId));
  const m = new Map<string, number>();
  for (const r of rows) {
    if (parents.has(r.partId)) continue;
    m.set(r.partId, (m.get(r.partId) ?? 0) + r.qty);
  }
  return m;
}

/**
 * Low-level code: 0 for a part nothing is built from, else one more
 * than its deepest user. MRP plans in this order so a component is
 * only netted once every parent has said what it needs.
 */
export function lowLevelCodes(boms: readonly BomDef[],
  partIds: readonly string[]): Map<string, number> {
  const users = new Map<string, Set<string>>();
  const owners = new Set(boms.filter((b) => b.status === "active")
    .map((b) => b.partId));
  for (const o of owners) {
    const b = pickBom(boms, o);
    if (b === null) continue;
    for (const l of b.lines) {
      const s = users.get(l.partId) ?? new Set<string>();
      s.add(o);
      users.set(l.partId, s);
    }
  }
  const memo = new Map<string, number>();
  const level = (id: string, path: string[]): number => {
    const m = memo.get(id);
    if (m !== undefined) return m;
    if (path.includes(id)) {
      throw new EngineError("BOM_CYCLE", `cycle: ${[...path, id].join(" > ")}`,
        { path: [...path, id].join(">") });
    }
    let n = 0;
    for (const u of users.get(id) ?? []) {
      n = Math.max(n, 1 + level(u, [...path, id]));
    }
    memo.set(id, n);
    return n;
  };
  return new Map(partIds.map((p) => [p, level(p, [])]));
}

/** The active BOMs that list the part, with the parent they build. */
export function whereUsed(boms: readonly BomDef[], partId: string)
  : { bomId: string; parentId: string }[] {
  const out: { bomId: string; parentId: string }[] = [];
  for (const b of boms) {
    if (b.status === "active" &&
      b.lines.some((l) => l.partId === partId)) {
      out.push({ bomId: b.id, parentId: b.partId });
    }
  }
  return out;
}

/** Material cost of one unit: bought parts at `unitCost`, made parts
 * rolled up from their own BOM. A missing cost is an error, never 0. */
export function rollUp(boms: readonly BomDef[], partId: string,
  unitCost: (partId: string) => number | null, opts: ExplodeOpts = {})
  : { material: number } {
  const walk = (id: string, path: string[]): number => {
    const b = pickBom(boms, id);
    if (b === null) {
      const c = unitCost(id);
      if (c === null) {
        throw new EngineError("NO_COST", `no cost for ${id}`, { id });
      }
      return whole(c, "cost");
    }
    let sum = 0;
    for (const l of liveLines(b, opts.choose)) {
      if (path.includes(l.partId)) {
        throw new EngineError("BOM_CYCLE",
          `cycle: ${[...path, l.partId].join(" > ")}`,
          { path: [...path, l.partId].join(">") });
      }
      sum += mulDiv(walk(l.partId, [...path, l.partId]) * l.qty,
        10000 + l.scrapBp, 10000);
    }
    return sum;
  };
  return { material: walk(partId, [partId]) };
}
