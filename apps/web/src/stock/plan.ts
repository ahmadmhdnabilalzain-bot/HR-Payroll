import { isValidIsoDate } from "@payroll/engine";
import { whyNotPlace, type LedgerEvent } from "../ledger/state";
import { clean } from "./clean";
import {
  ADJUST_REASONS,
  IN_SOURCES,
  isFils,
  isQty,
  MAX_FILS,
  MAX_QTY,
  OUT_REASONS,
  UNIT_IDS,
  type AdjustReason,
  type InSource,
  type ItemFields,
  type Movement,
  type OutReason,
  type StockState,
} from "./model";
import { avgCost, apply, lineValue, outValue, sound } from "./rules";
import { isSeed, itemOf, latestDate, moveOf, positionOf, voidOf, world }
  from "./world";

/** Why a step is refused, as a code; the words are in words.ts. */
export type Why =
  | "bad-item" | "bad-qty" | "bad-cost" | "need-ref" | "bad-reason"
  | "need-reason" | "bad-date" | "future" | "closed-month"
  | "soft-closed-month" | "no-open-month" | "before-latest" | "negative"
  | "no-cost" | "too-big" | "not-found" | "is-seed" | "already-voided"
  | "is-void" | "void-short" | "void-leftover" | "bad-code"
  | "code-taken" | "bad-name" | "bad-unit" | "bad-level" | "unit-locked";

export type MoveAction =
  | { type: "stk-in"; itemId: string; qty: number; unitCost: number;
    source: InSource; ref: string; date: string; by: string; on: string }
  | { type: "stk-out"; itemId: string; qty: number; reason: OutReason;
    ref: string; date: string; by: string; on: string }
  | { type: "stk-adjust"; itemId: string; qty: number;
    reason: AdjustReason; note: string; unitCost: number | null;
    date: string; by: string; on: string }
  | { type: "stk-void"; id: string; note: string; date: string;
    by: string; on: string };

/** A movement worked out, before it has an id or a name on it. */
export type Drawn = Pick<Movement, "itemId" | "kind" | "date" | "qty" |
  "dir" | "value" | "unitCost" | "reason" | "ref" | "note" | "voids">;

export type Plan = { ok: true; move: Drawn } | { ok: false; why: Why };
type Log = readonly LedgerEvent[];

const no = (why: Why): Plan => ({ ok: false, why });
const textOk = (t: string, min: number): boolean =>
  clean(t, 300).length >= min;

/** The date rules: a real day, not in the future, in an open month, not
 * before the item's latest movement (so costs follow the calendar). */
function dateWhy(s: StockState, log: Log, itemId: string, date: string,
  today: string): Why | null {
  if (!isValidIsoDate(date)) return "bad-date";
  if (date > today) return "future";
  const lock = whyNotPlace(log, date);
  if (lock === "closed-month" || lock === "soft-closed-month" ||
    lock === "no-open-month") return lock;
  return latestDate(world(s), itemId) > date ? "before-latest" : null;
}

/** Work out a movement and refuse it in words (a code) when it cannot
 * stand. The one place the stock rules live; the reducer and the forms
 * both ask it, so a button is never offered for a step that fails. */
export function planMove(s: StockState, log: Log, a: MoveAction): Plan {
  const w = world(s);
  const orig = a.type === "stk-void" ? moveOf(w, a.id) : undefined;
  if (a.type === "stk-void" && orig === undefined) return no("not-found");
  const itemId = orig?.itemId ?? (a.type === "stk-void" ? "" : a.itemId);
  if (itemOf(w, itemId) === undefined) return no("bad-item");
  const late = dateWhy(s, log, itemId, a.date, a.on);
  if (late !== null) return no(late);
  const pos = positionOf(w, itemId);
  switch (a.type) {
    case "stk-in": return planIn(a, pos.value);
    case "stk-out": return planOut(a, pos);
    case "stk-adjust": return planAdjust(a, pos);
    case "stk-void": return planVoid(s, a, orig!, pos);
  }
}

const draw = (a: { itemId: string; date: string }, d: Partial<Drawn> &
  Pick<Drawn, "kind" | "qty" | "dir" | "value">): Plan => ({ ok: true,
  move: { itemId: a.itemId, date: a.date, unitCost: null, reason: "",
    ref: "", note: "", voids: null, ...d } });

function planIn(a: Extract<MoveAction, { type: "stk-in" }>, held: number)
  : Plan {
  if (!isQty(a.qty)) return no("bad-qty");
  if (!isFils(a.unitCost) || a.unitCost < 1) return no("bad-cost");
  if (!(IN_SOURCES as readonly string[]).includes(a.source)) {
    return no("bad-reason");
  }
  if (!textOk(a.ref, 1)) return no("need-ref");
  const value = lineValue(a.qty, a.unitCost);
  if (value === null || held + value > MAX_FILS) return no("too-big");
  return draw(a, { kind: "in", qty: a.qty, dir: 1, value,
    unitCost: a.unitCost, reason: a.source, ref: clean(a.ref, 120) });
}

function planOut(a: Extract<MoveAction, { type: "stk-out" }>,
  pos: { qty: number; value: number }): Plan {
  if (!isQty(a.qty)) return no("bad-qty");
  if (!(OUT_REASONS as readonly string[]).includes(a.reason)) {
    return no("bad-reason");
  }
  if (!textOk(a.ref, 1)) return no("need-ref");
  const value = outValue(pos, a.qty);
  if (value === null) return no("negative");
  return draw(a, { kind: "out", qty: a.qty, dir: -1, value,
    reason: a.reason, ref: clean(a.ref, 120) });
}

function planAdjust(a: Extract<MoveAction, { type: "stk-adjust" }>,
  pos: { qty: number; value: number }): Plan {
  if (!isQty(a.qty)) return no("bad-qty");
  if (!(ADJUST_REASONS as readonly string[]).includes(a.reason)) {
    return no("bad-reason");
  }
  if (!textOk(a.note, 3)) return no("need-reason");
  const note = clean(a.note, 300);
  if (a.reason !== "count-up") {
    const value = outValue(pos, a.qty);
    if (value === null) return no("negative");
    return draw(a, { kind: "adjust", qty: a.qty, dir: -1, value,
      reason: a.reason, note });
  }
  const unit = a.unitCost ?? (pos.qty > 0 ? avgCost(pos) : 0);
  if (!isFils(unit) || unit < 1) return no("no-cost");
  const value = lineValue(a.qty, unit);
  if (value === null || pos.value + value > MAX_FILS) return no("too-big");
  return draw(a, { kind: "adjust", qty: a.qty, dir: 1, value,
    unitCost: unit, reason: a.reason, note });
}

function planVoid(s: StockState, a: Extract<MoveAction,
  { type: "stk-void" }>, orig: Movement,
pos: { qty: number; value: number }): Plan {
  const w = world(s);
  if (isSeed(orig.id)) return no("is-seed");
  if (orig.kind === "void") return no("is-void");
  if (voidOf(w, orig.id) !== undefined) return no("already-voided");
  if (!textOk(a.note, 3)) return no("need-reason");
  const back = { qty: orig.qty, dir: (orig.dir === 1 ? -1 : 1) as 1 | -1,
    value: orig.value };
  const after = apply(pos, back);
  if (after.qty < 0 || after.value < 0) return no("void-short");
  if (!sound(after)) return no("void-leftover");
  return draw({ itemId: orig.itemId, date: a.date }, { kind: "void",
    ...back, note: clean(a.note, 300), voids: orig.id });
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
  const w = world(s);
  if (w.items.some((i) => i.id !== except &&
    i.code.toUpperCase() === code)) return { ok: false, why: "code-taken" };
  const was = itemOf(w, except);
  const used = w.moves.some((m) => m.itemId === except);
  if (was !== undefined && used && was.unit !== f.unit) {
    return { ok: false, why: "unit-locked" };
  }
  return { ok: true, fields: { code, name, nameAr: clean(f.nameAr, 200),
    unit: f.unit, reorder: f.reorder, note: clean(f.note, 300) } };
}
