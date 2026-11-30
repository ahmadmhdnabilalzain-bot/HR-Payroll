// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area, NavCtx } from "../nav/types";
import { mayView, seatOfState } from "./access";
import { lowItems } from "./work";

const OFFICE = ["hr", "gm"] as const;
const at = (...rest: string[]) => ({ section: "stock" as const, rest });

const lowCount = (c: NavCtx): number | null => {
  if (!mayView(seatOfState(c.state))) return null;
  const n = lowItems(c.state, c.data.payCalendar().asOf).length;
  return n === 0 ? null : n;
};

/**
 * Stock: items, the movements journal, the low-stock list and the
 * valuation report, in Reports under "Finance links". HR and the General
 * manager work here; the IT manager sees no cost, so `noIt` keeps the
 * route closed to it. The one count is the number of items at or below
 * their reorder level: this module's own number, never a decision in
 * the approvals inbox, so "Waiting for a decision" does not move.
 */
export const AREAS: readonly Area[] = [
  { id: "stock.items", section: "reports", group: "finance",
    label: { en: "Stock items", ar: "أصناف المخزون" },
    status: "live", archetype: "custom", roles: OFFICE, noIt: true,
    route: at("items"),
    blurb: "What the company keeps in stock, with quantity and cost.",
    keywords: "stock inventory items products goods sku unit of " +
      "measure reorder level warehouse store cost" },
  { id: "stock.movements", section: "reports", group: "finance",
    label: { en: "Stock movements", ar: "حركات المخزون" },
    status: "live", archetype: "custom", roles: OFFICE, noIt: true,
    route: at("movements"),
    blurb: "Every stock in, out and adjustment, with its journal.",
    keywords: "stock movements inventory in out adjustment write off " +
      "damaged count journal books void" },
  { id: "stock.low", section: "reports", group: "finance",
    label: { en: "Low stock", ar: "مخزون منخفض" },
    status: "live", archetype: "custom", roles: OFFICE, noIt: true,
    route: at("low"), count: lowCount,
    blurb: "Items at or below their reorder level, and how many to order.",
    keywords: "low stock reorder level order shortage running out " +
      "inventory" },
  { id: "stock.valuation", section: "reports", group: "finance",
    label: { en: "Stock valuation", ar: "تقييم المخزون" },
    status: "live", archetype: "custom", roles: OFFICE, noIt: true,
    route: at("valuation"),
    blurb: "Quantity, average cost and value of stock as at today.",
    keywords: "stock valuation inventory value weighted average cost " +
      "report pdf 1320 opening balance" },
];
