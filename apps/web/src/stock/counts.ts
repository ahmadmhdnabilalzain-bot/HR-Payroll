import { isValidIsoDate } from "@payroll/engine";
import type { LedgerEvent } from "../ledger/state";
import { clean } from "./clean";
import { MAX_QTY, type Count, type CountLine, type Movement,
  type StockState, type World } from "./model";
import { planMove, type Why } from "./plan";
import { avgCost } from "./rules";
import { itemOf, moveOf, placeOf, positionOf, seqOf, world } from "./world";

export type CountAction =
  | { type: "stk-count-start"; locId: string; itemIds: string[];
    date: string; note: string; by: string; on: string }
  | { type: "stk-count-line"; id: string; itemId: string;
    counted: number; by: string; on: string }
  | { type: "stk-count-close"; id: string; date: string; by: string;
    on: string }
  | { type: "stk-count-cancel"; id: string; date: string; by: string;
    on: string };
export const COUNT_TYPES = ["stk-count-start", "stk-count-line",
  "stk-count-close", "stk-count-cancel"] as const;

type Log = readonly LedgerEvent[];
const FAR = "9999-12-31";

/**
 * Counts that reconcile. A count freezes what the system says at a
 * movement mark (`mark` = the movement counter then). Movements go on
 * while people count; every movement numbered at or after the mark was
 * recorded after the freeze. The adjustment at close is counted less
 * what the system said AT THE FREEZE, never less what it says now, so a
 * sale made while counting is not booked as a loss.
 */
export const openCountFor = (w: World, locId: string): Count | undefined =>
  w.counts.find((c) => c.locId === locId && c.status === "open");

/** Items that have units at a place now: the default list to count. */
export const stockedAt = (w: World, locId: string): string[] =>
  w.items.filter((i) => positionOf(w, i.id, FAR, locId).qty > 0)
    .map((i) => i.id);

export type StartPlan =
  | { ok: true; count: Count; next: StockState["next"] }
  | { ok: false; why: Why };

/** Freeze the system's units and value for each item at the place. */
export function planStart(s: StockState, a: Extract<CountAction,
  { type: "stk-count-start" }>): StartPlan {
  const w = world(s);
  if (placeOf(w, a.locId) === undefined) return { ok: false,
    why: "bad-place" };
  if (a.itemIds.length === 0) return { ok: false, why: "count-empty" };
  const seen = new Set<string>();
  for (const id of a.itemIds) {
    if (itemOf(w, id) === undefined || seen.has(id)) return { ok: false,
      why: "bad-item" };
    seen.add(id);
  }
  if (openCountFor(w, a.locId) !== undefined) return { ok: false,
    why: "count-open" };
  if (!isValidIsoDate(a.date)) return { ok: false, why: "bad-date" };
  if (a.date > a.on) return { ok: false, why: "future" };
  const lines: CountLine[] = a.itemIds.map((itemId) => {
    const p = positionOf(w, itemId, FAR, a.locId);
    return { itemId, snap: p.qty, snapValue: p.value, counted: null };
  });
  const count: Count = { id: `count-${s.next.count}`, locId: a.locId,
    date: a.date, mark: s.next.move, lines, status: "open", closed: "",
    made: {}, note: clean(a.note, 300), by: a.by, on: a.on };
  return { ok: true, count, next: { ...s.next,
    count: s.next.count + 1 } };
}

/** The line rule: an open count, an existing line, a whole number. */
export function lineWhy(s: StockState, id: string, itemId: string,
  counted: number): Why | null {
  const c = s.counts.find((x) => x.id === id);
  if (c === undefined) return "count-gone";
  if (c.status !== "open") return "count-closed";
  if (!c.lines.some((l) => l.itemId === itemId)) return "count-bad";
  return Number.isSafeInteger(counted) && counted >= 0 &&
    counted <= MAX_QTY ? null : "count-bad";
}

export type ClosePlan =
  | { ok: true; moves: Movement[]; next: StockState["next"] }
  | { ok: false; why: Why; itemId: string };

/**
 * Work out the close: one adjustment per non-zero variance, each
 * checked by planMove against the state the one before left (so two
 * lines cannot spend the same units). One refused line refuses the
 * whole close; the answer names the line and the code.
 */
export function planClose(s: StockState, log: Log, id: string,
  date: string, by: string, on: string): ClosePlan {
  const c = s.counts.find((x) => x.id === id);
  if (c === undefined) return { ok: false, why: "count-gone", itemId: "" };
  if (c.status !== "open") return { ok: false, why: "count-closed",
    itemId: "" };
  const open = c.lines.find((l) => l.counted === null);
  if (open !== undefined) return { ok: false, why: "count-uncounted",
    itemId: open.itemId };
  let work: StockState = s;
  const moves: Movement[] = [];
  for (const l of c.lines) {
    const variance = (l.counted ?? 0) - l.snap;
    if (variance === 0) continue;
    const w = world(work);
    const here = positionOf(w, l.itemId, FAR, c.locId);
    const code = itemOf(w, l.itemId)?.code ?? l.itemId;
    const unitCost = variance > 0 && here.qty === 0
      ? avgCost(positionOf(w, l.itemId)) : null;
    const r = planMove(work, log, { type: "stk-adjust", itemId: l.itemId,
      qty: Math.abs(variance), reason: variance > 0 ? "count-up"
        : "count-down", note: `Count ${c.id}: ${code}`, unitCost, date,
      by, on, locId: c.locId, ref: c.id });
    if (!r.ok) return { ok: false, why: r.why, itemId: l.itemId };
    const m: Movement = { id: `mov-${work.next.move}`, ...r.move, by, on };
    moves.push(m);
    work = { ...work, moves: [...work.moves, m],
      next: { ...work.next, move: work.next.move + 1 } };
  }
  return { ok: true, moves, next: work.next };
}

export function reduceCount(p: StockState, log: Log, a: CountAction):
  StockState | null {
  switch (a.type) {
    case "stk-count-start": {
      const r = planStart(p, a);
      return r.ok ? { ...p, counts: [...p.counts, r.count], next: r.next }
        : null;
    }
    case "stk-count-line": {
      if (lineWhy(p, a.id, a.itemId, a.counted) !== null) return null;
      return { ...p, counts: p.counts.map((c) => c.id !== a.id ? c
        : { ...c, lines: c.lines.map((l) => l.itemId === a.itemId
          ? { ...l, counted: a.counted } : l) }) };
    }
    case "stk-count-close": {
      const r = planClose(p, log, a.id, a.date, a.by, a.on);
      if (!r.ok) return null;
      const made: Record<string, string> = {};
      for (const m of r.moves) made[m.itemId] = m.id;
      return { ...p, moves: [...p.moves, ...r.moves],
        counts: p.counts.map((c) => c.id !== a.id ? c
          : { ...c, status: "closed", closed: a.date, made }),
        next: r.next };
    }
    case "stk-count-cancel": {
      const c = p.counts.find((x) => x.id === a.id);
      if (c === undefined || c.status !== "open") return null;
      return { ...p, counts: p.counts.map((x) => x.id !== a.id ? x
        : { ...x, status: "cancelled", closed: a.date }) };
    }
  }
}

/** One count line as the sheet and the reports read it. */
export interface CountLineView {
  itemId: string;
  snap: number;
  snapValue: number;
  counted: number | null;
  /** Net units moved at the place since the freeze, other than by this
   * count's own adjustment. */
  since: number;
  /** counted less the system at the freeze; null until counted. */
  variance: number | null;
  /** What the system holds at the place now. */
  systemNow: number;
  /** The adjustment the close made, if closed and non-zero. */
  move: Movement | null;
}

/** The movements at a place after the freeze, apart from the count's own. */
export const movesSince = (w: World, c: Count, itemId: string):
  Movement[] => w.moves.filter((m) => m.itemId === itemId &&
  m.locId === c.locId && seqOf(m.id) >= c.mark && m.ref !== c.id);

export function countLines(w: World, c: Count): CountLineView[] {
  return c.lines.map((l) => {
    const since = movesSince(w, c, l.itemId)
      .reduce((n, m) => n + m.dir * m.qty, 0);
    const made = c.made[l.itemId];
    return { itemId: l.itemId, snap: l.snap, snapValue: l.snapValue,
      counted: l.counted, since,
      variance: l.counted === null ? null : l.counted - l.snap,
      systemNow: positionOf(w, l.itemId, FAR, c.locId).qty,
      move: made === undefined ? null : moveOf(w, made) ?? null };
  });
}

/** The value of a line's adjustment in signed fils; 0 with none. */
export const countVarianceValue = (line: CountLineView): number =>
  line.move === null ? 0 : line.move.dir * line.move.value;
