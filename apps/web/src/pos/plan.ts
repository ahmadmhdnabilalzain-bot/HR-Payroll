import type { LedgerEvent } from "../ledger/state";
import type { Seat } from "./access";
import { maySignOff, mayWork } from "./access";
import { buildSale, priceCart, type CartLineIn } from "./build";
import {
  MAX_LINES,
  MAX_QTY,
  MAX_SALE,
  TILL,
  type Fils,
  type Method,
  type Payment,
  type Refund,
  type Return,
  type ReturnLine,
  type Sale,
} from "./model";
import { cardTerminal, demoRef, stockPort } from "./ports";
import { isPct, reasonOk, whyNotDated, withinLimit, type Why } from "./rules";
import { refundShare } from "./vat";
import {
  nextDemoRef,
  nextSeq,
  openShift,
  paidBy,
  productOf,
  refundedBy,
  returnedOf,
  saleOf,
  statsOf,
  type World,
} from "./world";

export interface PayIn { method: Method; amount: Fils; tendered: Fils }

export interface SaleIn {
  lines: CartLineIn[];
  salePct: number;
  saleSignoffId?: string;
  discReason: string;
  payments: PayIn[];
  by: string;
  on: string;
}

/** What a step reads besides the world: who, the lock log, the host. */
export interface Ctx {
  seat: Seat;
  log: readonly LedgerEvent[];
  /** The whole state, handed to the stock port. */
  host: unknown;
}

type Planned<T> = { ok: true; value: T } | { ok: false; why: Why };
const no = (why: Why): { ok: false; why: Why } => ({ ok: false, why });

/**
 * Work out a sale and refuse it in words (a code) when it cannot stand.
 * The one place the till's rules live; the reducer and the screen both
 * ask it. Pure: the card terminal and the stock port are read, never
 * changed.
 */
export function planSale(w: World, c: Ctx, a: SaleIn)
  : Planned<{ sale: Sale; used: string[] }> {
  if (!mayWork(c.seat)) return no("seat");
  const sh = openShift(w);
  if (sh === undefined) return no("no-shift");
  const locked = whyNotDated(c.log, a.on);
  if (locked !== null) return no(locked);
  if (a.lines.length === 0 || a.lines.length > MAX_LINES) {
    return no("bad-lines");
  }
  const products = new Map(w.products.map((p) => [p.id, p]));
  for (const l of a.lines) {
    const p = products.get(l.productId);
    if (p === undefined || !p.active) return no("bad-product");
    if (!Number.isSafeInteger(l.qty) || l.qty < 1 || l.qty > MAX_QTY) {
      return no("bad-qty");
    }
    if (!isPct(l.linePct)) return no("bad-pct");
  }
  if (!isPct(a.salePct)) return no("bad-pct");
  const anyDisc = a.salePct > 0 || a.lines.some((l) => l.linePct > 0);
  if (anyDisc && !reasonOk(a.discReason)) return no("need-reason");
  const used = signoffsFor(w, c, a);
  if (!used.ok) return no(used.why);
  const stock = stockWhy(c, a, products);
  if (stock !== null) return no(stock);
  const seq = nextSeq(w).sale;
  const { priced } = priceCart(products, a.lines, a.salePct, a.on);
  if (priced.subtotal > MAX_SALE) return no("too-big");
  if (priced.total <= 0) return no("zero-total");
  const pays = payments(w, a.payments, priced.total, w.offline);
  if (!pays.ok) return no(pays.why);
  const sale = buildSale({ id: `sale-${w.sales.length + 1}`, till: TILL,
    shiftId: sh.id, date: a.on, cashier: a.by, seq, lines: a.lines,
    salePct: a.salePct, discReason: anyDisc ? a.discReason.trim() : "",
    signoffs: used.value, sync: w.offline ? "queued" : "synced" },
  products, () => pays.value);
  return { ok: true, value: { sale, used: used.value } };
}

/** The sign-offs a discount above the seat's limit needs, or why not. */
function signoffsFor(w: World, c: Ctx, a: SaleIn): Planned<string[]> {
  const ids: string[] = [];
  const need = (id: string | undefined, kind: "line" | "sale",
    pct: number): Why | null => {
    if (withinLimit(w.setup, c.seat.role, kind, pct)) return null;
    const s = w.signoffs.find((x) => x.id === id);
    if (s === undefined || s.status !== "signed" || s.usedBy !== "" ||
      s.kind !== kind || s.pct < pct || s.requestedBy !== a.by ||
      ids.includes(s.id)) return "over-limit";
    ids.push(s.id);
    return null;
  };
  for (const l of a.lines) {
    const why = need(l.signoffId, "line", l.linePct);
    if (why !== null) return no(why);
  }
  const why = need(a.saleSignoffId, "sale", a.salePct);
  return why === null ? { ok: true, value: ids } : no(why);
}

/** A stocked line that asks for more than is free is refused: stock's
 * own rule is that stock never goes below nothing. With no stock link
 * there is nothing to check. */
function stockWhy(c: Ctx, a: SaleIn,
  products: ReadonlyMap<string, { stockCode: string }>): Why | null {
  const want = new Map<string, number>();
  for (const l of a.lines) {
    const code = products.get(l.productId)?.stockCode ?? "";
    if (code !== "") want.set(code, (want.get(code) ?? 0) + l.qty);
  }
  for (const [code, qty] of want) {
    const free = stockPort().available(c.host, code);
    if (free !== null && free < qty) return "stock";
  }
  return null;
}

/** Payments that settle the total exactly, or why not. */
function payments(w: World, pays: readonly PayIn[], total: Fils,
  offline: boolean): Planned<Payment[]> {
  const out: Payment[] = [];
  let ref = nextDemoRef(w);
  if (pays.length === 0 || pays.length > 2) return no("pay-sum");
  for (const p of pays) {
    if (!Number.isSafeInteger(p.amount) || p.amount < 1) return no("pay-sum");
    if (p.method === "cash" ? !w.setup.cash : !w.setup.card) {
      return no("pay-method");
    }
    if (p.method === "cash") {
      const t = p.tendered === 0 ? p.amount : p.tendered;
      if (t < p.amount) return no("short-cash");
      out.push({ method: "cash", amount: p.amount, tendered: t,
        change: t - p.amount, ref: "" });
    } else {
      if (offline) return no("offline-card");
      if (cardTerminal().charge(p.amount).outcome !== "accepted") {
        return no("declined");
      }
      out.push({ method: "card", amount: p.amount, tendered: 0, change: 0,
        ref: demoRef(ref) });
      ref += 1;
    }
  }
  const sum = out.reduce((n, p) => n + p.amount, 0);
  return sum === total ? { ok: true, value: out } : no("pay-sum");
}

export interface VoidIn { saleId: string; reason: string; by: string;
  on: string }

/** A sale may be voided while its shift is open and nothing is back. */
export function planVoid(w: World, c: Ctx, a: VoidIn): Planned<Sale> {
  if (!mayWork(c.seat)) return no("seat");
  const s = saleOf(w, a.saleId);
  if (s === undefined) return no("not-found");
  if (s.void !== null) return no("voided");
  if (!reasonOk(a.reason)) return no("need-reason");
  const sh = w.shifts.find((x) => x.id === s.shiftId);
  if (sh === undefined || sh.status !== "open") return no("closed-shift");
  if (w.returns.some((r) => r.saleId === s.id)) return no("has-returns");
  const locked = whyNotDated(c.log, a.on);
  if (locked !== null) return no(locked);
  return { ok: true, value: { ...s, void: { reason: a.reason.trim(),
    by: a.by, on: a.on } } };
}

export interface ReturnIn {
  saleId: string;
  lines: { lineId: string; qty: number }[];
  reason: string;
  by: string;
  on: string;
}

/** What a return gives back, and how it is paid out (card first, up to
 * what the card paid and has not had back; the rest in cash). */
export function planReturn(w: World, c: Ctx, a: ReturnIn)
  : Planned<Return> {
  if (!mayWork(c.seat)) return no("seat");
  const sh = openShift(w);
  if (sh === undefined) return no("no-shift");
  const s = saleOf(w, a.saleId);
  if (s === undefined) return no("not-found");
  if (s.void !== null) return no("voided");
  if (!reasonOk(a.reason)) return no("need-reason");
  const locked = whyNotDated(c.log, a.on);
  if (locked !== null) return no(locked);
  const lines: ReturnLine[] = [];
  for (const x of a.lines.filter((y) => y.qty > 0)) {
    const l = s.lines.find((y) => y.id === x.lineId);
    if (l === undefined || !Number.isSafeInteger(x.qty) ||
      lines.some((y) => y.lineId === x.lineId)) return no("bad-return");
    const done = returnedOf(w, l.id);
    if (x.qty + done.qty > l.qty) return no("returned");
    const share = refundShare(l, done, x.qty);
    lines.push({ lineId: l.id, qty: x.qty, ...share });
  }
  if (lines.length === 0) return no("bad-return");
  const net = lines.reduce((n, l) => n + l.net, 0);
  const vat = lines.reduce((n, l) => n + l.vat, 0);
  const total = net + vat;
  const cardLeft = paidBy(s, "card") - refundedBy(w, s.id, "card");
  const card = Math.min(total, Math.max(0, cardLeft));
  const cashPart = total - card;
  const refunds: Refund[] = [];
  let ref = nextDemoRef(w);
  if (card > 0) {
    if (w.offline) return no("offline-card");
    if (cardTerminal().refund(card).outcome !== "accepted") {
      return no("declined");
    }
    refunds.push({ method: "card", amount: card, ref: demoRef(ref) });
    ref += 1;
  }
  if (cashPart > 0) {
    if (cashPart > statsOf(w, sh).expected) return no("drawer");
    refunds.push({ method: "cash", amount: cashPart, ref: "" });
  }
  const seq = nextSeq(w).ret;
  return { ok: true, value: { id: `ret-${w.returns.length + 1}`,
    number: `RF-${s.till}-${String(seq).padStart(4, "0")}`, saleId: s.id,
    shiftId: sh.id, date: a.on, by: a.by, lines, net, vat, total, refunds,
    reason: a.reason.trim() } };
}

/** May this seat sign off this discount? (Not their own request.) */
export function whySignoff(w: World, c: Ctx, id: string, by: string):
  Why | null {
  if (!maySignOff(c.seat)) return "seat";
  const s = w.signoffs.find((x) => x.id === id);
  if (s === undefined) return "not-found";
  if (s.status !== "waiting") return "not-waiting";
  if (s.requestedBy === by) return "own-signoff";
  return withinLimit(w.setup, c.seat.role, s.kind, s.pct) ? null
    : "signer-limit";
}
