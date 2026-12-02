import { cleanReason, isDeclineReason } from "../demo/decline-reason";
import type { LedgerEvent } from "../ledger/state";
import type { GrantId } from "../nav/seats";
import {
  mayEditSetup,
  mayPrice,
  mayWork,
  maySignOff,
  seatOfState,
  type Seat,
} from "./access";
import {
  planReturn,
  planSale,
  planVoid,
  whySignoff,
  type Ctx,
  type ReturnIn,
  type SaleIn,
  type VoidIn,
} from "./plan";
import {
  POS_INITIAL,
  TILL,
  type PosSetup,
  type PosSlice,
  type PosState,
  type ProductFields,
  type Shift,
  type Counts,
} from "./model";
import {
  cleanProduct,
  cleanSetup,
  countsOk,
  isPct,
  reasonOk,
  tidyCount,
  whyNotDated,
  whyNotProduct,
  whyNotSetup,
  withinLimit,
  clean,
} from "./rules";
import { stockPort } from "./ports";
import { countTotal, nextSeq, openShift, shiftOf, statsOf, world }
  from "./world";

export type PosAction =
  | { type: "pos-product-add"; fields: ProductFields; by: string;
    on: string }
  | { type: "pos-product-edit"; id: string; fields: ProductFields;
    by: string }
  | { type: "pos-setup"; setup: PosSetup; by: string; on: string }
  | { type: "pos-shift-open"; count: Counts; by: string; on: string }
  | { type: "pos-shift-close"; id: string; count: Counts; reason: string;
    by: string; on: string }
  | ({ type: "pos-sale" } & SaleIn)
  | ({ type: "pos-void" } & VoidIn)
  | ({ type: "pos-return" } & ReturnIn)
  | { type: "pos-signoff-ask"; kind: "line" | "sale"; pct: number;
    subject: string; by: string; on: string }
  | { type: "pos-signoff-decide"; id: string; by: string; on: string }
    & ({ verdict: "sign-off" } | { verdict: "decline"; reason: string })
  | { type: "pos-offline"; offline: boolean; by: string; day: string }
  | { type: "pos-sync"; by: string; on: string };

export const POS_TYPES = ["pos-product-add", "pos-product-edit",
  "pos-setup", "pos-shift-open", "pos-shift-close", "pos-sale",
  "pos-void", "pos-return", "pos-signoff-ask", "pos-signoff-decide",
  "pos-offline", "pos-sync"] as const;

/** What the reducer reads besides its own slice. */
export type Host = PosSlice & { role: Seat["role"];
  seatGrants: readonly GrantId[]; readOnly: boolean;
  ledgerLog: readonly LedgerEvent[] };

/**
 * The till's reducer. Every step is checked by its plan (plan.ts, rules.ts)
 * and a step that fails returns the state untouched, so it writes no audit
 * line. Nothing is ever deleted: a void keeps the sale with its reason, a
 * return is its own record. Stock moves in an effect after this reducer
 * (wiring/pos-stock.adapter.ts), never here.
 */
export function reducePos<S extends Host>(s: S, a: PosAction): S {
  const seat = seatOfState(s);
  const p = s.pos;
  const w = world(p);
  const ctx: Ctx = { seat, log: s.ledgerLog, host: s };
  const set = (n: PosState | null): S => n === null ? s
    : { ...s, pos: n };
  switch (a.type) {
    case "pos-product-add": {
      if (!mayPrice(seat) || !stockCodeOk(s, a.fields)) return s;
      if (whyNotProduct(w, a.fields, "") !== null) return s;
      return set({ ...p, products: [...p.products, { id:
        `pos-${p.next.product}`, ...cleanProduct(a.fields), by: a.by,
      on: a.on }], next: { ...p.next, product: p.next.product + 1 } });
    }
    case "pos-product-edit": {
      if (!mayPrice(seat) || !w.products.some((x) => x.id === a.id)) {
        return s;
      }
      if (!stockCodeOk(s, a.fields) ||
        whyNotProduct(w, a.fields, a.id) !== null) return s;
      return set({ ...p, edits: { ...p.edits,
        [a.id]: cleanProduct(a.fields) } });
    }
    case "pos-setup": {
      if (!mayEditSetup(seat) || whyNotSetup(a.setup) !== null) return s;
      return set({ ...p, setup: cleanSetup(a.setup) });
    }
    case "pos-shift-open": {
      if (!mayWork(seat) || openShift(w) !== undefined) return s;
      if (!countsOk(a.count) || whyNotDated(s.ledgerLog, a.on) !== null) {
        return s;
      }
      const sh: Shift = { id: `shift-${w.shifts.length + 1}`,
        number: `SH-${TILL}-${String(nextSeq(w).shift).padStart(4, "0")}`,
        till: TILL, cashier: a.by, openedOn: a.on,
        float: countTotal(a.count), floatCount: tidyCount(a.count),
        status: "open", closedOn: "", closedBy: "", counted: 0,
        countedCount: {}, expected: 0, variance: 0, reason: "" };
      return set({ ...p, shifts: [...p.shifts, sh] });
    }
    case "pos-shift-close": return set(closeShift(s, w, a));
    case "pos-sale": {
      const r = planSale(w, ctx, a);
      if (!r.ok) return s;
      const used = new Set(r.value.used);
      return set({ ...p, sales: [...p.sales, r.value.sale],
        signoffs: p.signoffs.map((x) => used.has(x.id)
          ? { ...x, usedBy: r.value.sale.id } : x) });
    }
    case "pos-void": {
      const r = planVoid(w, ctx, a);
      if (!r.ok) return s;
      return set({ ...p, sales: p.sales.map((x) => x.id === a.saleId
        ? r.value : x) });
    }
    case "pos-return": {
      const r = planReturn(w, ctx, a);
      return r.ok ? set({ ...p, returns: [...p.returns, r.value] }) : s;
    }
    case "pos-signoff-ask": {
      if (!mayWork(seat) || (a.kind !== "line" && a.kind !== "sale")) {
        return s;
      }
      if (!isPct(a.pct) || a.pct < 1 || clean(a.subject, 120) === "" ||
        withinLimit(w.setup, seat.role, a.kind, a.pct)) return s;
      return set({ ...p, signoffs: [...p.signoffs, {
        id: `so-${p.signoffs.length + 1}`, kind: a.kind, pct: a.pct,
        subject: clean(a.subject, 120), requestedBy: a.by,
        requestedOn: a.on, status: "waiting", by: "", on: "", note: "",
        usedBy: "" }] });
    }
    case "pos-signoff-decide": {
      if (whySignoff(w, ctx, a.id, a.by) !== null || !maySignOff(seat)) {
        return s;
      }
      // The one rule for every decline: no valid reason, no decline.
      if (a.verdict === "decline" && !isDeclineReason(a.reason)) return s;
      return set({ ...p, signoffs: p.signoffs.map((x) => x.id === a.id
        ? { ...x, status: a.verdict === "sign-off" ? "signed"
          : "declined", by: a.by, on: a.on,
          note: a.verdict === "decline" ? cleanReason(a.reason) : "" }
        : x) });
    }
    case "pos-offline": {
      if (!mayWork(seat) || p.offline === a.offline) return s;
      return set({ ...p, offline: a.offline });
    }
    case "pos-sync": {
      if (!mayWork(seat) || w.sales.every((x) => x.sync !== "queued")) {
        return s;
      }
      return set({ ...p, sales: p.sales.map((x) => x.sync === "queued"
        ? { ...x, sync: "synced" } : x) });
    }
  }
}

/** A linked stock code must be a real stock item while stock is there. */
function stockCodeOk(s: unknown, f: ProductFields): boolean {
  const code = f.stockCode.trim().toUpperCase();
  const port = stockPort();
  return code === "" || !port.present || port.available(s, code) !== null;
}

function closeShift(s: Host, w: ReturnType<typeof world>,
  a: Extract<PosAction, { type: "pos-shift-close" }>): PosState | null {
  const sh = shiftOf(w, a.id);
  if (!mayWork(seatOfState(s)) || sh === undefined ||
    sh.status !== "open") return null;
  if (!countsOk(a.count) || whyNotDated(s.ledgerLog, a.on) !== null) {
    return null;
  }
  const st = statsOf(w, sh);
  if (st.queued > 0) return null;
  if (a.on < sh.openedOn) return null;
  const counted = countTotal(a.count);
  const variance = counted - st.expected;
  if (variance !== 0 && !reasonOk(a.reason)) return null;
  const closed: Shift = { ...sh, status: "closed", closedOn: a.on,
    closedBy: a.by, counted, countedCount: tidyCount(a.count),
    expected: st.expected, variance,
    reason: variance === 0 ? "" : clean(a.reason, 300) };
  return { ...s.pos, shifts: s.pos.shifts.map((x) => x.id === a.id
    ? closed : x) };
}

export { POS_INITIAL };
export type { PosSlice, PosState };
