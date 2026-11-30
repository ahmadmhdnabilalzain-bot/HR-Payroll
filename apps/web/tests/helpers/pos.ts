import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoData } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type Action, type DemoState, type Role }
  from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { priceCart } from "../../src/pos/build";
import type { PosAction } from "../../src/pos/state";
import type { PayIn } from "../../src/pos/plan";
import { world } from "../../src/pos/world";

/** Helpers for the till tests: the demo state, one action at a time. */
export const d = buildDemoData();
export const hr = personFor(d, "hr");
export const gm = personFor(d, "gm");
export const mgr = personFor(d, "manager");
export const DAY = d.payCalendar().asOf;

export const as = (role: Role, s: DemoState = INITIAL): DemoState =>
  ({ ...s, role });

export interface Walk { s: DemoState; trail: string[] }
export const start = (s: DemoState = INITIAL): Walk => ({ s, trail: [] });

/** One action as the app does it: the state, then its audit line. */
export function go(w: Walk, role: Role, a: PosAction | Action): Walk {
  const before = as(role, w.s);
  const next = reduce(before, a as Action);
  const entry = next === before ? null : auditFor(a as Action, before, d);
  const s = entry === null ? next : reduce(next, { type: "audit-append",
    entry });
  return { s, trail: entry === null ? w.trail : [...w.trail,
    entry.action] };
}

export const idOf = (s: DemoState, sku: string): string =>
  world(s.pos).products.find((p) => p.sku === sku)!.id;

export type Cart = [sku: string, qty: number, pct?: number][];

/** The total a cart comes to, as the till prices it. */
export function totalOf(s: DemoState, cart: Cart, salePct = 0): number {
  const w = world(s.pos);
  const pm = new Map(w.products.map((p) => [p.id, p]));
  return priceCart(pm, cart.map(([k, q, p]) => ({ productId: idOf(s, k),
    qty: q, linePct: p ?? 0 })), salePct, DAY).priced.total;
}

export const cashAll = (total: number): PayIn[] =>
  [{ method: "cash", amount: total, tendered: 0 }];
export const cardAll = (total: number): PayIn[] =>
  [{ method: "card", amount: total, tendered: 0 }];

export const openShift = (by = hr, count = { "10000": 5 }): PosAction =>
  ({ type: "pos-shift-open", count, by, on: DAY });

export function saleA(s: DemoState, cart: Cart, by = hr,
  pay: "cash" | "card" = "cash", salePct = 0, reason = ""): PosAction {
  const t = totalOf(s, cart, salePct);
  return { type: "pos-sale", lines: cart.map(([k, q, p]) => ({
    productId: idOf(s, k), qty: q, linePct: p ?? 0 })), salePct,
  discReason: reason, payments: pay === "cash" ? cashAll(t) : cardAll(t),
  by, on: DAY };
}

export const closeA = (id: string, count: Record<string, number>,
  reason = "", by = hr): PosAction => ({ type: "pos-shift-close", id,
  count, reason, by, on: DAY });
