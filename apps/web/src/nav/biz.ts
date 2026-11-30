import type { MessageKey } from "../i18n/t";
import type { IconName } from "../ui/Icon";
import { ALL_AREAS } from "./areas";
import { areasFor, routeOf } from "./registry";
import type { Viewer } from "./seats";
import type { Area, AreaRoute, BizId, NavCtx } from "./types";

/**
 * The business areas people ask for by name: Finance, Sales, Purchase
 * and Stock. They are not new data and not new bar words: their pages
 * live as tabs inside Pay and Reports, and each area here is a view
 * over the registry that LINKS to those pages (the same Area records,
 * the same routes, the same role and module rules). An area a seat
 * cannot reach is never listed, so a seat with none of a business's
 * pages gets no entry for it (IT sees no Sales, an employee none).
 */
export type { BizId };

export interface BizGroup {
  id: string;
  label: MessageKey;
  /** The areas of the registry that belong to this group. */
  has(a: Area): boolean;
}

export interface Biz {
  id: BizId;
  label: MessageKey;
  icon: IconName;
  /** Area ids tried in order for the entry's own landing page. */
  landing: readonly string[];
  groups: readonly BizGroup[];
}

const section = (a: Area): string | null =>
  typeof a.route === "function" ? null : a.route.section;
const inSection = (...names: string[]) => (a: Area): boolean => {
  const s = section(a);
  return s !== null && names.includes(s);
};
const ids = (...list: string[]) => (a: Area): boolean => list.includes(a.id);
const not = (f: (a: Area) => boolean) => (a: Area): boolean => !f(a);

const BOOKS = (a: Area): boolean => inSection("ledger", "books")(a) &&
  !ids("ledger.feed", "ledger.expense-map")(a);

export const BIZ: readonly Biz[] = [
  { id: "finance", label: "nav.bizFinance", icon: "finance",
    landing: ["ledger.trial", "ledger.journals"],
    groups: [
      { id: "books", label: "nav.bizBooks", has: BOOKS },
      { id: "bank", label: "nav.bizBank",
        has: ids("ledger.feed", "pay.recon", "reports.recon") },
      { id: "tax", label: "nav.bizTax",
        has: inSection("taxreturns", "einvoice") },
      { id: "plan", label: "nav.bizPlan", has: (a) =>
        inSection("budgets", "assets")(a) ||
        ids("reports.cost-budget", "entities.ledger")(a) },
    ] },
  { id: "sales", label: "nav.bizSales", icon: "sales",
    landing: ["crm.pipeline", "crm.overview", "sales.invoices"],
    groups: [
      { id: "crm", label: "nav.bizCrm", has: inSection("crm") },
      { id: "invoicing", label: "nav.bizInvoicing",
        has: inSection("sales") },
      { id: "till", label: "nav.bizTill", has: inSection("pos") },
    ] },
  { id: "purchase", label: "nav.bizPurchase", icon: "purchase",
    landing: ["purchase.orders", "purchase.requisitions", "payables.bills"],
    groups: [
      { id: "buying", label: "nav.bizBuying", has: inSection("purchase") },
      { id: "suppliers", label: "nav.bizSuppliers",
        has: inSection("payables") },
    ] },
  { id: "stock", label: "nav.bizStock", icon: "stock",
    landing: ["stock.items", "stock.valuation"],
    groups: [
      { id: "levels", label: "nav.bizLevels", has: ids("stock.items",
        "stock.low", "stock.byplace", "stock.locations") },
      { id: "moves", label: "nav.bizMoves", has: ids("stock.movements",
        "stock.transfers", "stock.receipts", "stock.reservations") },
      { id: "counts", label: "nav.bizCounts", has: not(ids("stock.items",
        "stock.low", "stock.byplace", "stock.locations", "stock.movements",
        "stock.transfers", "stock.receipts", "stock.reservations")) },
    ] },
];

export const BIZ_IDS: readonly BizId[] = BIZ.map((b) => b.id);

export const isBiz = (x: string | null): x is BizId =>
  BIZ_IDS.some((b) => b === x);

export const bizDef = (id: BizId): Biz =>
  BIZ.find((b) => b.id === id) ?? BIZ[0]!;

/** The business a registry area belongs to, whoever may see it. */
export function bizOfArea(a: Area): BizId | null {
  const inStock = inSection("stock")(a);
  if (inStock) return "stock";
  for (const b of BIZ) {
    if (b.id !== "stock" && b.groups.some((g) => g.has(a))) return b.id;
  }
  return null;
}

/** The business of an area id (search ties go to the business pages). */
export function bizOfId(id: string): BizId | null {
  const a = ALL_AREAS.find((x) => x.id === id);
  return a === undefined ? null : bizOfArea(a);
}

/** The areas of one business this seat may open, in registry order. */
export function bizAreas(who: Viewer, id: BizId): Area[] {
  const b = bizDef(id);
  return areasFor(who).filter((a) => bizOfArea(a) === id &&
    b.groups.some((g) => g.has(a)));
}

/** The businesses this seat has at least one page in. */
export function bizFor(who: Viewer): BizId[] {
  return BIZ_IDS.filter((id) => bizAreas(who, id).length > 0);
}

/** The page the entry itself opens (its first landing page the seat
 * reaches, else the first page of the business). */
export function bizRoute(who: Viewer, id: BizId, c: NavCtx): AreaRoute {
  const list = bizAreas(who, id);
  const pick = bizDef(id).landing.map((l) => list.find((a) => a.id === l))
    .find((a) => a !== undefined) ?? list[0];
  return pick === undefined ? { section: "home" } : routeOf(pick, c);
}

/** The business a path belongs to, for "you are here" (the longest
 * area route that starts the path; null off the business pages). */
export function bizOfRoute(who: Viewer, r: AreaRoute, c: NavCtx)
  : BizId | null {
  const path = [r.section, ...(r.rest ?? [])];
  let hit: BizId | null = null;
  let len = 0;
  for (const a of areasFor(who)) {
    const b = bizOfArea(a);
    if (b === null) continue;
    const ar = routeOf(a, c);
    const k = [ar.section, ...(ar.rest ?? [])];
    if (k.length <= len || k.length > path.length) continue;
    if (!k.every((x, i) => path[i] === x)) continue;
    hit = b;
    len = k.length;
  }
  return hit;
}
