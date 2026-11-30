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
  { id: "stock.locations", section: "reports", group: "finance",
    label: { en: "Stock locations", ar: "مواقع المخزون" },
    status: "live", archetype: "custom", roles: OFFICE, noIt: true,
    route: at("locations"),
    blurb: "Warehouses, locations and bins, and what each holds.",
    keywords: "stock locations warehouse bin shelf store site place" },
  { id: "stock.transfers", section: "reports", group: "finance",
    label: { en: "Stock transfers", ar: "تحويلات المخزون" },
    status: "live", archetype: "custom", roles: OFFICE, noIt: true,
    route: at("transfers"),
    blurb: "Move stock between locations, with an in-transit step.",
    keywords: "stock transfer move between locations in transit shortage " +
      "receive" },
  { id: "stock.reservations", section: "reports", group: "finance",
    label: { en: "Stock reservations", ar: "حجوزات المخزون" },
    status: "live", archetype: "custom", roles: OFFICE, noIt: true,
    route: at("reservations"),
    blurb: "Stock held for an order or a job, so it cannot be sold twice.",
    keywords: "stock reservation reserve hold allocate free stock expiry " +
      "release" },
  { id: "stock.counts", section: "reports", group: "finance",
    label: { en: "Stock counts", ar: "جرد المخزون" },
    status: "live", archetype: "custom", roles: OFFICE, noIt: true,
    route: at("counts"),
    blurb: "Count a location, freeze a snapshot and reconcile the difference.",
    keywords: "stock count stocktake cycle count freeze snapshot variance " +
      "adjust reconcile" },
  { id: "stock.receipts", section: "reports", group: "finance",
    label: { en: "Stock receipts", ar: "استلام المخزون" },
    status: "live", archetype: "custom", roles: OFFICE, noIt: true,
    route: at("receipts"),
    blurb: "Receive goods against purchase orders.",
    keywords: "stock receipt receive goods purchase order po incoming grn" },
  { id: "stock.byplace", section: "reports", group: "finance",
    label: { en: "Stock by location", ar: "المخزون حسب الموقع" },
    status: "live", archetype: "custom", roles: OFFICE, noIt: true,
    route: at("by-place"),
    blurb: "Quantity, average cost and value for each item in each location.",
    keywords: "stock by location warehouse bin valuation report pdf" },
  { id: "stock.variances", section: "reports", group: "finance",
    label: { en: "Count variances", ar: "فروقات الجرد" },
    status: "live", archetype: "custom", roles: OFFICE, noIt: true,
    route: at("variances"),
    blurb: "What each closed count found against the system.",
    keywords: "stock count variances report pdf shrinkage loss gain" },
];
