// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area, AreaRoute } from "../nav/types";

const OFFICE = ["hr", "gm"] as const;
const TILL = ["hr", "gm", "manager"] as const;
const at = (...rest: string[]): AreaRoute => ({ section: "pos", rest });

/**
 * Point of sale, under its own group of the pay section: the till, an
 * overview, receipts, shifts, returns, the price list and Setup. HR and
 * the General manager open every page; a manager runs the till and reads
 * receipts, shifts and returns (the discount limit is set in Setup). The
 * IT manager sees no money, so `noIt` keeps every route closed to it.
 * None of these ids is a decision in the approvals inbox, and none has a
 * count, so "Waiting for a decision" never moves.
 */
export const AREAS: readonly Area[] = [
  { id: "pos.till", section: "pay", group: "pos",
    label: { en: "Till", ar: "نقطة البيع" }, status: "live",
    archetype: "custom", roles: TILL, noIt: true, route: at("till"),
    keywords: "till point of sale pos checkout cashier barcode scan " +
      "basket receipt cash card shift نقطة البيع صندوق كاشير باركود" },
  { id: "pos.overview", section: "pay", group: "pos",
    label: { en: "Point of sale overview", ar: "نظرة عامة على نقطة البيع" },
    status: "live", archetype: "custom", roles: TILL, noIt: true,
    route: at(),
    keywords: "point of sale overview today sales shift status queue " +
      "offline sync مبيعات اليوم" },
  { id: "pos.sales", section: "pay", group: "pos",
    label: { en: "Till sales", ar: "مبيعات الصندوق" }, status: "live",
    archetype: "custom", roles: TILL, noIt: true, route: at("sales"),
    keywords: "till sales receipts receipt list void reprint pos " +
      "إيصالات مبيعات" },
  { id: "pos.shifts", section: "pay", group: "pos",
    label: { en: "Till shifts", ar: "ورديات الصندوق" }, status: "live",
    archetype: "custom", roles: TILL, noIt: true, route: at("shifts"),
    keywords: "till shift open close float cash count variance over " +
      "short report وردية عد النقد فرق" },
  { id: "pos.returns", section: "pay", group: "pos",
    label: { en: "Till returns", ar: "مرتجعات الصندوق" }, status: "live",
    archetype: "custom", roles: TILL, noIt: true, route: at("returns"),
    keywords: "till returns refund receipt back pos مرتجعات استرداد" },
  { id: "pos.products", section: "pay", group: "pos",
    label: { en: "Till products", ar: "منتجات الصندوق" }, status: "live",
    archetype: "custom", roles: OFFICE, noIt: true, route: at("products"),
    keywords: "till products price list barcode sku vat pos catalogue " +
      "أسعار منتجات باركود" },
  { id: "pos.setup", section: "pay", group: "pos",
    label: { en: "Till setup", ar: "إعدادات الصندوق" }, status: "live",
    archetype: "custom", roles: OFFICE, noIt: true, route: at("setup"),
    keywords: "till setup discount limit role payment methods receipt " +
      "footer vat rule source pos حد الخصم إعدادات" },
];
