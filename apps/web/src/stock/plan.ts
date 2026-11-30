import { isValidIsoDate } from "@payroll/engine";
import { whyNotPlace, type LedgerEvent } from "../ledger/state";
import { clean } from "./clean";
import {
  ADJUST_REASONS,
  DEFAULT_LOC,
  IN_SOURCES,
  isFils,
  isQty,
  MAX_FILS,
  MAX_QTY,
  OUT_REASONS,
  UNIT_IDS,
  CAT_IDS,
  type CatId,
  type AdjustReason,
  type InSource,
  type ItemFields,
  type Movement,
  type OutReason,
  type PoRef,
  type StockState,
} from "./model";
import type { IncomingLine } from "./ports";
import { avgCost, apply, lineValue, outValue, sound } from "./rules";
import { isSeed, itemOf, latestDate, moveOf, placeOf, positionOf,
  reservedQty, voidOf, world } from "./world";
import { receivedAgainst } from "./receipts";

/** Why a step is refused, as a code; the words are in words.ts. */
export type Why =
  | "bad-item" | "bad-qty" | "bad-cost" | "need-ref" | "bad-reason"
  | "need-reason" | "bad-date" | "future" | "closed-month"
  | "soft-closed-month" | "no-open-month" | "before-latest" | "negative"
  | "no-cost" | "too-big" | "not-found" | "is-seed" | "already-voided"
  | "is-void" | "void-short" | "void-leftover" | "bad-code"
  | "code-taken" | "bad-name" | "bad-unit" | "bad-level" | "unit-locked"
  | "bad-place" | "reserved" | "res-bad" | "res-gone" | "po-unknown"
  | "po-over" | "is-xfer" | "same-place" | "xfer-gone" | "xfer-closed"
  | "recv-over" | "place-code" | "place-bad-parent" | "place-name"
  | "place-used" | "count-bad" | "count-open" | "count-gone"
  | "count-closed" | "count-uncounted" | "count-empty" | "bad-max"
  | "req-bad" | "req-gone" | "bad-until" | "bad-cat";

export type MoveAction =
  | { type: "stk-in"; itemId: string; qty: number; unitCost: number;
    source: InSource; ref: string; date: string; by: string; on: string;
    locId?: string; po?: PoRef }
  | { type: "stk-out"; itemId: string; qty: number; reason: OutReason;
    ref: string; date: string; by: string; on: string; locId?: string;
    resId?: string }
  | { type: "stk-adjust"; itemId: string; qty: number;
    reason: AdjustReason; note: string; unitCost: number | null;
    date: string; by: string; on: string; locId?: string; ref?: string }
  | { type: "stk-void"; id: string; note: string; date: string;
    by: string; on: string };

/** A movement worked out, before it has an id or a name on it. */
export type Drawn = Pick<Movement, "itemId" | "locId" | "xfer" | "po" |
  "res" | "kind" | "date" | "qty" | "dir" | "value" | "unitCost" |
  "reason" | "ref" | "note" | "voids">;

export type Plan = { ok: true; move: Drawn } | { ok: false; why: Why };
type Log = readonly LedgerEvent[];

const no = (why: Why): Plan => ({ ok: false, why });
const textOk = (t: string, min: number): boolean =>
  clean(t, 300).length >= min;

/** The date rules: a real day, not in the future, in an open month, not
 * before the item's latest movement (so costs follow the calendar). */
export function dateWhy(s: StockState, log: Log, itemId: string,
  date: string, today: string): Why | null {
  if (!isValidIsoDate(date)) return "bad-date";
  if (date > today) return "future";
  const lock = whyNotPlace(log, date);
  if (lock === "closed-month" || lock === "soft-closed-month" ||
    lock === "no-open-month") return lock;
  return latestDate(world(s), itemId) > date ? "before-latest" : null;
}

/**
 * THE ONE PLACE stock may leave a place. Every step that takes units
 * out (stock out, a count down, a write-off, a transfer dispatch, taking
 * a stock in back) asks this, so a reservation cannot be walked round:
 * on hand at the place, less live holds, is what may leave. `res` is
 * the hold a stock out consumes (its units may leave on top). Returns
 * the cost at the place's average, or why not.
 */
export function takeOut(s: StockState, itemId: string, locId: string,
  qty: number, today: string, res?: string):
  { ok: true; value: number } | { ok: false; why: Why } {
  const w = world(s);
  if (placeOf(w, locId) === undefined) return { ok: false,
    why: "bad-place" };
  const pos = positionOf(w, itemId, "9999-12-31", locId);
  const value = outValue(pos, qty);
  if (value === null) return { ok: false, why: "negative" };
  let allow = 0;
  if (res !== undefined) {
    const r = w.res.find((x) => x.id === res);
    if (r === undefined || r.status !== "held" || r.itemId !== itemId ||
      r.locId !== locId || (r.until !== "" && r.until < today)) {
      return { ok: false, why: "res-bad" };
    }
    if (qty > r.qty) return { ok: false, why: "res-bad" };
    allow = r.qty;
  }
  const held = reservedQty(w, itemId, today, locId) - allow;
  return pos.qty - qty < held ? { ok: false, why: "reserved" }
    : { ok: true, value };
}

/** Work out a movement and refuse it in words (a code) when it cannot
 * stand. The one place the stock rules live; the reducer and the forms
 * both ask it, so a button is never offered for a step that fails.
 * `inc` is the purchase port's open lines, needed for a receipt. */
export function planMove(s: StockState, log: Log, a: MoveAction,
  inc: readonly IncomingLine[] = []): Plan {
  const w = world(s);
  const orig = a.type === "stk-void" ? moveOf(w, a.id) : undefined;
  if (a.type === "stk-void" && orig === undefined) return no("not-found");
  const itemId = orig?.itemId ?? (a.type === "stk-void" ? "" : a.itemId);
  if (itemOf(w, itemId) === undefined) return no("bad-item");
  const late = dateWhy(s, log, itemId, a.date, a.on);
  if (late !== null) return no(late);
  const loc = a.type === "stk-void" ? orig!.locId
    : a.locId ?? DEFAULT_LOC;
  if (placeOf(w, loc) === undefined) return no("bad-place");
  const pos = positionOf(w, itemId, "9999-12-31", loc);
  switch (a.type) {
    case "stk-in": return planIn(s, a, loc, pos.value, inc);
    case "stk-out": return planOut(s, a, loc);
    case "stk-adjust": return planAdjust(s, a, loc, pos);
    case "stk-void": return planVoid(s, a, orig!, pos);
  }
}

const draw = (a: { itemId: string; date: string }, loc: string,
  d: Partial<Drawn> & Pick<Drawn, "kind" | "qty" | "dir" | "value">):
  Plan => ({ ok: true, move: { itemId: a.itemId, date: a.date,
  locId: loc, xfer: null, po: null, res: null, unitCost: null,
  reason: "", ref: "", note: "", voids: null, ...d } });

export { draw };

function planIn(s: StockState, a: Extract<MoveAction,
  { type: "stk-in" }>, loc: string, held: number,
inc: readonly IncomingLine[]): Plan {
  if (!isQty(a.qty)) return no("bad-qty");
  if (!isFils(a.unitCost) || a.unitCost < 1) return no("bad-cost");
  if (!(IN_SOURCES as readonly string[]).includes(a.source)) {
    return no("bad-reason");
  }
  if (!textOk(a.ref, 1)) return no("need-ref");
  const value = lineValue(a.qty, a.unitCost);
  if (value === null || held + value > MAX_FILS) return no("too-big");
  const po = a.po ?? null;
  if (po !== null) {
    const line = inc.find((l) => l.poId === po.id && l.lineId === po.line);
    const item = itemOf(world(s), a.itemId);
    if (line === undefined || item === undefined ||
      line.itemCode !== item.code) return no("po-unknown");
    if (a.source !== "purchase") return no("bad-reason");
    if (a.qty > line.qty - receivedAgainst(world(s), po)) {
      return no("po-over");
    }
  } else if (a.source === "purchase") return no("po-unknown");
  return draw(a, loc, { kind: "in", qty: a.qty, dir: 1, value, po,
    unitCost: a.unitCost, reason: a.source, ref: clean(a.ref, 120) });
}

function planOut(s: StockState, a: Extract<MoveAction,
  { type: "stk-out" }>, loc: string): Plan {
  if (!isQty(a.qty)) return no("bad-qty");
  if (!(OUT_REASONS as readonly string[]).includes(a.reason)) {
    return no("bad-reason");
  }
  if (!textOk(a.ref, 1)) return no("need-ref");
  const t = takeOut(s, a.itemId, loc, a.qty, a.on, a.resId);
  if (!t.ok) return no(t.why);
  return draw(a, loc, { kind: "out", qty: a.qty, dir: -1, value: t.value,
    reason: a.reason, ref: clean(a.ref, 120), res: a.resId ?? null });
}

function planAdjust(s: StockState, a: Extract<MoveAction,
  { type: "stk-adjust" }>, loc: string,
pos: { qty: number; value: number }): Plan {
  if (!isQty(a.qty)) return no("bad-qty");
  if (!(ADJUST_REASONS as readonly string[]).includes(a.reason)) {
    return no("bad-reason");
  }
  if (!textOk(a.note, 3)) return no("need-reason");
  const note = clean(a.note, 300);
  const ref = clean(a.ref ?? "", 120);
  if (a.reason !== "count-up") {
    const t = takeOut(s, a.itemId, loc, a.qty, a.on);
    if (!t.ok) return no(t.why);
    return draw(a, loc, { kind: "adjust", qty: a.qty, dir: -1,
      value: t.value, reason: a.reason, note, ref });
  }
  const unit = a.unitCost ?? (pos.qty > 0 ? avgCost(pos) : 0);
  if (!isFils(unit) || unit < 1) return no("no-cost");
  const value = lineValue(a.qty, unit);
  if (value === null || pos.value + value > MAX_FILS) return no("too-big");
  return draw(a, loc, { kind: "adjust", qty: a.qty, dir: 1, value,
    unitCost: unit, reason: a.reason, note, ref });
}

function planVoid(s: StockState, a: Extract<MoveAction,
  { type: "stk-void" }>, orig: Movement,
pos: { qty: number; value: number }): Plan {
  const w = world(s);
  if (isSeed(orig.id)) return no("is-seed");
  if (orig.kind === "void") return no("is-void");
  if (orig.xfer !== null) return no("is-xfer");
  if (voidOf(w, orig.id) !== undefined) return no("already-voided");
  if (!textOk(a.note, 3)) return no("need-reason");
  const back = { qty: orig.qty, dir: (orig.dir === 1 ? -1 : 1) as 1 | -1,
    value: orig.value };
  const after = apply(pos, back);
  if (after.qty < 0 || after.value < 0) return no("void-short");
  if (!sound(after)) return no("void-leftover");
  if (back.dir === -1 && after.qty < reservedQty(w, orig.itemId, a.on,
    orig.locId)) return no("reserved");
  return draw({ itemId: orig.itemId, date: a.date }, orig.locId,
    { kind: "void", ...back, note: clean(a.note, 300), voids: orig.id,
      res: null, po: null });
}

/** The fields of an item, cleaned; a code for what is wrong, or ok. */
export function itemFieldsOk(s: StockState, f: ItemFields, except: string):
  { ok: true; fields: ItemFields } | { ok: false; why: Why } {
  const code = clean(f.code, 20).toUpperCase().replace(/\s+/g, "");
  if (!/^[A-Z0-9][A-Z0-9._-]{0,19}$/.test(code)) {
    return { ok: false, why: "bad-code" };
  }
  const name = clean(f.name, 200);
  if (name === "") return { ok: false, why: "bad-name" };
  if (!UNIT_IDS.includes(f.unit)) return { ok: false, why: "bad-unit" };
  if (!Number.isSafeInteger(f.reorder) || f.reorder < 0 ||
    f.reorder > MAX_QTY) return { ok: false, why: "bad-level" };
  const max = f.max ?? 0;
  if (!Number.isSafeInteger(max) || max < 0 || max > MAX_QTY ||
    (max > 0 && max <= f.reorder)) return { ok: false, why: "bad-max" };
  const w = world(s);
  if (w.items.some((i) => i.id !== except &&
    i.code.toUpperCase() === code)) return { ok: false, why: "code-taken" };
  const was = itemOf(w, except);
  const used = w.moves.some((m) => m.itemId === except);
  if (was !== undefined && used && was.unit !== f.unit) {
    return { ok: false, why: "unit-locked" };
  }
  const cat = f.cat ?? "office";
  if (!CAT_IDS.includes(cat)) return { ok: false, why: "bad-cat" };
  return { ok: true, fields: { code, name, nameAr: clean(f.nameAr, 200),
    unit: f.unit, cat: cat as CatId, reorder: f.reorder, max,
    note: clean(f.note, 300) } };
}
