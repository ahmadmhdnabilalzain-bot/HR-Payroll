import { isValidIsoDate, signOffRoute, type RouteRule } from
  "@payroll/engine";
import { cleanReason, isDeclineReason } from "../demo/decline-reason";
import { isExpenseAccount } from "../payables/chart";
import { isFils, type PayablesSlice } from "../payables/model";
import { world } from "../payables/world";
import { maySetUp, mayBuy, seatOfState, signRole } from "./access";
import { orderAmounts } from "./derive";
import { clean, MAX_LINES, numberOf, reasonOk, swap, withPurchase,
  type Host } from "./helpers";
import {
  DEFAULT_SETTINGS,
  PO_TAX_CODES,
  type Order,
  type OrderLine,
  type OrderTerms,
  type PoTaxCode,
  type PurchaseRole,
  type PurchaseState,
  type Tolerances,
} from "./model";
import { stockPort } from "./ports";

/**
 * Purchase orders and the purchase settings (area 3). Every step is
 * checked here, never trusted from a screen: the seat, the person
 * (nobody signs what they made or sent, nor two steps of one route),
 * the step order, the numbers (safe, not negative, not oversized), the
 * supplier (Payables' master), the account, the tax code and the
 * dates. Any refusal returns the state unchanged.
 *
 * VERSIONS: revising a signed-off or sent order keeps the old lines
 * and terms in `versions` and starts a new draft. Once goods are
 * received or billed, a line keeps at least that quantity, its tax
 * code, account and item, and cannot be removed; the supplier cannot
 * change.
 */

/** A line as typed; `id` is "" for a new line, else the line it edits. */
export interface PoLineInput {
  id: string;
  description: string;
  qtyMilli: number;
  unitFils: number;
  taxCode: PoTaxCode;
  account: string;
  itemId: string | null;
}

export interface OrderInput {
  /** "" for a new order. */
  id: string;
  supplierId: string;
  costCentre: string;
  /** Where it began (kept from the first save; ignored on an edit). */
  reqId: string | null;
  rfqId: string | null;
  lines: PoLineInput[];
  terms: OrderTerms;
}

/** An order row as this area keeps it: who closed or cancelled it. */
export type PoOrder = Order & { closedBy?: string | null };

export type PoAction =
  | { type: "pur-po-save"; order: OrderInput; by: string; on: string }
  | { type: "pur-po-delete"; id: string; by: string }
  | { type: "pur-po-submit"; id: string; by: string; on: string }
  | { type: "pur-po-takeback"; id: string; by: string }
  | { type: "pur-po-decide"; id: string; by: string; on: string }
    & ({ verdict: "sign-off" } | { verdict: "decline"; reason: string })
  | { type: "pur-po-undo"; id: string; by: string }
  | { type: "pur-po-send"; id: string; by: string; on: string }
  | { type: "pur-po-unsend"; id: string; by: string }
  | { type: "pur-po-revise"; id: string; reason: string; by: string;
    on: string }
  | { type: "pur-po-close"; id: string; reason: string; by: string;
    on: string }
  | { type: "pur-po-reopen"; id: string; by: string }
  | { type: "pur-po-cancel"; id: string; reason: string; by: string;
    on: string }
  | { type: "pur-set-tolerances"; tolerances: Tolerances;
    overReceiptBp: number; by: string }
  | { type: "pur-set-routes"; routes: RouteRule[]; by: string }
  | { type: "pur-set-reset"; by: string };

export const PO_TYPES = ["pur-po-save", "pur-po-delete", "pur-po-submit",
  "pur-po-takeback", "pur-po-decide", "pur-po-undo", "pur-po-send",
  "pur-po-unsend", "pur-po-revise", "pur-po-close", "pur-po-reopen",
  "pur-po-cancel", "pur-set-tolerances", "pur-set-routes",
  "pur-set-reset"] as const;

/** The most a line may order: a million units. */
export const MAX_QTY_MILLI = 1_000_000_000;
/** The most a tolerance or over-receipt limit may be: 50 per cent. */
export const MAX_BP = 5000;
export const MAX_PAY_DAYS = 365;
const ROLES: readonly PurchaseRole[] = ["department-head",
  "finance-officer", "gm"];
const CENTRE = /^(\*|[A-Za-z0-9][A-Za-z0-9-]{0,19})$/;

const isCount = (n: unknown, max: number): n is number =>
  typeof n === "number" && Number.isSafeInteger(n) && n >= 0 && n <= max;

/** The person who made the order's current version. */
export const makerOf = (o: Order): string =>
  o.versions.length === 0 ? o.by : o.versions[o.versions.length - 1]!.by;

/** The step a signer would sign next, or null when none is due. */
export const nextStep = (o: Order): PurchaseRole | null =>
  o.state !== "waiting" ? null : o.route[o.signs.length] ?? null;

/** Received per line, from the receipts (derive's rule, kept local). */
function received(p: PurchaseState, id: string): Record<string, number> {
  const out: Record<string, number> = {};
  for (const r of p.receipts) {
    if (r.orderId !== id) continue;
    for (const l of r.lines) {
      out[l.orderLineId] = (out[l.orderLineId] ?? 0) + l.qtyMilli;
    }
  }
  return out;
}

/** Billed per line: every bill entered against the order counts here,
 * handed over or not, so a line a bill names stays put. */
function billed(p: PurchaseState, id: string): Record<string, number> {
  const out: Record<string, number> = {};
  for (const i of p.invoices) {
    if (i.orderId !== id) continue;
    for (const l of i.lines) {
      out[l.orderLineId] = (out[l.orderLineId] ?? 0) + l.qtyMilli;
    }
  }
  return out;
}

/** The floor of each line: the most received or billed so far. */
export function floorOf(p: PurchaseState, id: string)
  : Record<string, number> {
  const r = received(p, id);
  const b = billed(p, id);
  const out: Record<string, number> = {};
  for (const k of new Set([...Object.keys(r), ...Object.keys(b)])) {
    out[k] = Math.max(r[k] ?? 0, b[k] ?? 0);
  }
  return out;
}

/** Has anything been received or billed against the order? */
export const touched = (p: PurchaseState, id: string): boolean =>
  p.receipts.some((r) => r.orderId === id) ||
  p.invoices.some((i) => i.orderId === id);

const suppliersOf = (s: Host): string[] => {
  const pay = (s as Partial<PayablesSlice>).payables;
  return pay === undefined ? [] : world(pay).suppliers.map((x) => x.id);
};

function termsOk(t: OrderTerms): OrderTerms | null {
  if (!isCount(t.payDays, MAX_PAY_DAYS)) return null;
  if (t.deliveryDate !== "" && !isValidIsoDate(t.deliveryDate)) return null;
  return { payDays: t.payDays, deliveryDate: t.deliveryDate,
    deliverTo: clean(t.deliverTo, 200), notes: clean(t.notes, 1000) };
}

function lineOk(l: PoLineInput, id: string): OrderLine | null {
  if (!(PO_TAX_CODES as readonly string[]).includes(l.taxCode)) return null;
  if (!isCount(l.qtyMilli, MAX_QTY_MILLI) || l.qtyMilli === 0) return null;
  if (!isFils(l.unitFils) || !isExpenseAccount(l.account)) return null;
  if (BigInt(l.qtyMilli) * BigInt(l.unitFils) >
    BigInt(1_000_000_000_000) * 1000n) return null;
  const st = stockPort();
  if (l.itemId !== null && (!st.on || !st.hasItem(l.itemId))) return null;
  const description = clean(l.description, 200);
  if (description === "") return null;
  return { id, description, qtyMilli: l.qtyMilli, unitFils: l.unitFils,
    taxCode: l.taxCode, account: l.account, itemId: l.itemId };
}

/** The new lines, or null when one is refused or breaks the floor. */
function linesOk(p: PurchaseState, i: OrderInput, base: Order | undefined)
  : { lines: OrderLine[]; used: number } | null {
  if (i.lines.length === 0 || i.lines.length > MAX_LINES) return null;
  const have = new Set(base?.lines.map((l) => l.id) ?? []);
  const ids = i.lines.map((l) => l.id).filter((x) => x !== "");
  if (new Set(ids).size !== ids.length || ids.some((x) => !have.has(x))) {
    return null;
  }
  let n = p.next.line;
  const out: OrderLine[] = [];
  for (const l of i.lines) {
    const made = lineOk(l, l.id === "" ? `pol-${n++}` : l.id);
    if (made === null) return null;
    out.push(made);
  }
  if (base !== undefined) {
    const floor = floorOf(p, base.id);
    for (const old of base.lines) {
      const f = floor[old.id] ?? 0;
      if (f === 0) continue;
      const now = out.find((x) => x.id === old.id);
      if (now === undefined || now.qtyMilli < f ||
        now.taxCode !== old.taxCode || now.account !== old.account ||
        now.itemId !== old.itemId) return null;
    }
  }
  return { lines: out, used: n - p.next.line };
}

function save<S extends Host>(s: S, a: Extract<PoAction,
  { type: "pur-po-save" }>): S {
  const p = s.purchase;
  const i = a.order;
  const base = i.id === "" ? undefined : p.orders.find((x) => x.id === i.id);
  if (i.id !== "" && (base === undefined || base.state !== "draft" ||
    makerOf(base) !== a.by)) return s;
  if (!isValidIsoDate(a.on)) return s;
  if (!suppliersOf(s).includes(i.supplierId)) return s;
  if (base !== undefined && base.supplierId !== i.supplierId &&
    touched(p, base.id)) return s;
  const costCentre = clean(i.costCentre, 20);
  if (!CENTRE.test(costCentre) || costCentre === "*") return s;
  const terms = termsOk(i.terms);
  if (terms === null) return s;
  if (base === undefined) {
    if (i.reqId !== null && !p.requisitions.some((r) => r.id === i.reqId &&
      r.state === "signed-off")) return s;
    if (i.rfqId !== null && !p.rfqs.some((r) => r.id === i.rfqId &&
      r.state === "awarded")) return s;
  }
  const made = linesOk(p, i, base);
  if (made === null) return s;
  const next = { ...p.next, line: p.next.line + made.used };
  if (base !== undefined) {
    return withPurchase(s, { orders: swap(p.orders, base.id, (o) => ({
      ...o, supplierId: i.supplierId, costCentre, lines: made.lines,
      terms, signs: [], route: [] })), next });
  }
  const n = p.next.order;
  const order: Order = { id: `po-${n}`, number: numberOf("PO", n),
    version: 1, supplierId: i.supplierId, reqId: i.reqId, rfqId: i.rfqId,
    costCentre, lines: made.lines, terms, state: "draft", route: [],
    signs: [], versions: [], by: a.by, on: a.on, submittedBy: null,
    sentOn: null, closedOn: null, closeReason: "" };
  return withPurchase(s, { orders: [...p.orders, order],
    next: { ...next, order: n + 1 } });
}

/** A route rule set the reducer accepts: see `routesProblem`. */
export function routesProblem(rules: readonly RouteRule[]):
  "no-star" | "centre" | "twice" | "no-tier" | "steps" | "order" |
  "no-limit" | "amount" | null {
  if (!Array.isArray(rules) || rules.length === 0 || rules.length > 50) {
    return "no-star";
  }
  if (!rules.some((r) => r.costCentre === "*")) return "no-star";
  const seen = new Set<string>();
  for (const r of rules) {
    if (typeof r.costCentre !== "string" || !CENTRE.test(r.costCentre)) {
      return "centre";
    }
    if (seen.has(r.costCentre)) return "twice";
    seen.add(r.costCentre);
    if (!Array.isArray(r.tiers) || r.tiers.length === 0 ||
      r.tiers.length > 10) return "no-tier";
    let last = -1;
    for (const [k, t] of r.tiers.entries()) {
      const steps = t.steps;
      if (!Array.isArray(steps) || steps.length === 0 || steps.length > 3 ||
        steps.some((x) => !ROLES.includes(x)) ||
        new Set(steps).size !== steps.length) return "steps";
      const end = k === r.tiers.length - 1;
      if (t.upToFils === null) {
        if (!end) return "order";
        continue;
      }
      if (!isFils(t.upToFils) || t.upToFils === 0) return "amount";
      if (t.upToFils <= last) return "order";
      last = t.upToFils;
    }
    if (r.tiers[r.tiers.length - 1]!.upToFils !== null) return "no-limit";
  }
  return null;
}

/** A tolerance set the reducer accepts (basis points and fils). */
export const tolerancesOk = (t: Tolerances, over: number): boolean =>
  isCount(t.qtyBp, MAX_BP) && isCount(t.priceBp, MAX_BP) &&
  isFils(t.absFils) && isCount(over, MAX_BP);

export function reducePo<S extends Host>(s: S, a: PoAction): S {
  const p = s.purchase;
  const seat = seatOfState(s);
  const find = (id: string): PoOrder | undefined =>
    p.orders.find((x) => x.id === id);
  const put = (id: string, f: (o: PoOrder) => PoOrder): S =>
    withPurchase(s, { orders: swap(p.orders, id, f) });
  const dated = (on: string): boolean => isValidIsoDate(on);
  if (a.type.startsWith("pur-set-")) {
    if (!maySetUp(seat)) return s;
    switch (a.type) {
      case "pur-set-tolerances": {
        if (!tolerancesOk(a.tolerances, a.overReceiptBp)) return s;
        const t = a.tolerances;
        return withPurchase(s, { settings: { ...p.settings,
          tolerances: { qtyBp: t.qtyBp, priceBp: t.priceBp,
            absFils: t.absFils }, overReceiptBp: a.overReceiptBp } });
      }
      case "pur-set-routes": {
        if (routesProblem(a.routes) !== null) return s;
        const routes = a.routes.map((r) => ({ costCentre: r.costCentre,
          tiers: r.tiers.map((t) => ({ upToFils: t.upToFils,
            steps: [...t.steps] })) }));
        return withPurchase(s, { settings: { ...p.settings, routes } });
      }
      case "pur-set-reset":
        return withPurchase(s, { settings: DEFAULT_SETTINGS });
      default: return s;
    }
  }
  if (a.type === "pur-po-decide") {
    const o = find(a.id);
    const step = o === undefined ? null : nextStep(o);
    if (o === undefined || step === null || !dated(a.on) ||
      signRole(seat) !== step || a.by === o.by || a.by === makerOf(o) ||
      a.by === o.submittedBy || o.signs.some((x) => x.by === a.by)) {
      return s;
    }
    // The one rule for every decline: no valid reason, no decline.
    if (a.verdict === "decline" && !isDeclineReason(a.reason)) return s;
    const sign = { role: step, by: a.by, on: a.on, verdict: a.verdict,
      reason: a.verdict === "decline" ? cleanReason(a.reason) : "" };
    return put(a.id, (x) => {
      const signs = [...x.signs, sign];
      return { ...x, signs, state: a.verdict === "decline" ? "draft"
        : signs.length === x.route.length ? "signed-off" : "waiting" };
    });
  }
  if (a.type === "pur-po-undo") {
    const o = find(a.id);
    const last = o?.signs[o.signs.length - 1];
    if (o === undefined || last === undefined || last.by !== a.by) return s;
    const ok = last.verdict === "decline" ? o.state === "draft"
      : o.signs.length === o.route.length ? o.state === "signed-off"
        : o.state === "waiting";
    if (!ok) return s;
    return put(a.id, (x) => ({ ...x, state: "waiting",
      signs: x.signs.slice(0, -1) }));
  }
  if (!mayBuy(seat)) return s;
  switch (a.type) {
    case "pur-po-save": return save(s, a);
    case "pur-po-delete": {
      const o = find(a.id);
      if (o === undefined || o.state !== "draft" || o.version !== 1 ||
        o.by !== a.by || touched(p, o.id)) return s;
      return withPurchase(s, { orders: p.orders.filter((x) =>
        x.id !== a.id) });
    }
    case "pur-po-submit": {
      const o = find(a.id);
      if (o === undefined || o.state !== "draft" || makerOf(o) !== a.by ||
        !dated(a.on) || !isValidIsoDate(o.terms.deliveryDate) ||
        o.lines.length === 0 || !suppliersOf(s).includes(o.supplierId)) {
        return s;
      }
      const route = signOffRoute(orderAmounts(o).net, o.costCentre,
        p.settings.routes);
      if (route.length === 0) return s;
      return put(a.id, (x) => ({ ...x, state: "waiting", route: [...route],
        signs: [], submittedBy: a.by }));
    }
    case "pur-po-takeback": {
      const o = find(a.id);
      if (o === undefined || o.state !== "waiting" ||
        o.submittedBy !== a.by || o.signs.length > 0) return s;
      return put(a.id, (x) => ({ ...x, state: "draft", route: [],
        submittedBy: null }));
    }
    case "pur-po-send": {
      const o = find(a.id);
      if (o === undefined || o.state !== "signed-off" || !dated(a.on)) {
        return s;
      }
      return put(a.id, (x) => ({ ...x, state: "sent", sentOn: a.on }));
    }
    case "pur-po-unsend": {
      const o = find(a.id);
      if (o === undefined || o.state !== "sent" || touched(p, o.id)) return s;
      return put(a.id, (x) => ({ ...x, state: "signed-off", sentOn: null }));
    }
    case "pur-po-revise": {
      const o = find(a.id);
      if (o === undefined || (o.state !== "signed-off" &&
        o.state !== "sent") || !reasonOk(a.reason) || !dated(a.on)) {
        return s;
      }
      return put(a.id, (x) => ({ ...x, version: x.version + 1,
        versions: [...x.versions, { version: x.version, lines: x.lines,
          terms: x.terms, reason: clean(a.reason, 300), by: a.by,
          on: a.on }],
        state: "draft", route: [], signs: [], submittedBy: null,
        sentOn: null }));
    }
    case "pur-po-close": {
      const o = find(a.id);
      if (o === undefined || (o.state !== "signed-off" &&
        o.state !== "sent") || !reasonOk(a.reason) || !dated(a.on)) {
        return s;
      }
      return put(a.id, (x) => ({ ...x, state: "closed", closedOn: a.on,
        closeReason: clean(a.reason, 300), closedBy: a.by }));
    }
    case "pur-po-reopen": {
      const o = find(a.id);
      if (o === undefined || o.state !== "closed" || o.closedBy !== a.by) {
        return s;
      }
      return put(a.id, (x) => ({ ...x, state: x.sentOn === null
        ? "signed-off" : "sent", closedOn: null, closeReason: "",
      closedBy: null }));
    }
    case "pur-po-cancel": {
      const o = find(a.id);
      if (o === undefined || o.state === "closed" ||
        o.state === "cancelled" || touched(p, o.id) ||
        !reasonOk(a.reason) || !dated(a.on)) return s;
      return put(a.id, (x) => ({ ...x, state: "cancelled", closedOn: a.on,
        closeReason: clean(a.reason, 300), closedBy: a.by }));
    }
    default: return s;
  }
}
