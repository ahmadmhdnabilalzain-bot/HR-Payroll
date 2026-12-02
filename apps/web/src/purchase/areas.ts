// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area, NavCtx } from "../nav/types";
import { purchaseToSign } from "./decisions";

const ROLES = ["hr", "gm", "manager"] as const;
const at = (...rest: string[]) => ({ section: "purchase" as const, rest });
/** What the viewer signs or matches in Purchasing: one count with the
 * manager's Home card (purchase/homeTile.ts, same function). */
const count = (c: NavCtx): number | null => {
  const n = purchaseToSign(c.data, c.state);
  return n === 0 ? null : n;
};

/**
 * Purchasing: requisitions, quotes, orders, receipts, bills to match,
 * commitments and supplier performance, in the Pay section's "This
 * month" group (nav/groups.ts is WP1's, so no new group is added).
 * Finance seats join once nav/seats.ts lists these ids for them (the
 * merge note in the module's LEDGER entry), as Payables did.
 */
export const AREAS: readonly Area[] = [
  { id: "purchase.requisitions", section: "pay", group: "month",
    label: { en: "Purchase requisitions", ar: "طلبات الشراء" },
    status: "live", archetype: "custom", roles: ROLES,
    route: at("requisitions"), count,
    keywords: "purchase requisition request buy department head sign off" },
  { id: "purchase.rfq", section: "pay", group: "month",
    label: { en: "Supplier quotes", ar: "عروض أسعار الموردين" },
    status: "live", archetype: "custom", roles: ROLES, route: at("rfq"),
    keywords: "rfq request for quotation quote compare supplier price" },
  { id: "purchase.orders", section: "pay", group: "month",
    label: { en: "Purchase orders", ar: "أوامر الشراء" },
    status: "live", archetype: "custom", roles: ROLES, route: at("orders"),
    keywords: "purchase order po supplier terms version pdf letterhead" },
  { id: "purchase.receipts", section: "pay", group: "month",
    label: { en: "Goods received", ar: "استلام البضائع" },
    status: "live", archetype: "custom", roles: ROLES,
    route: at("receipts"),
    keywords: "goods receipt grn delivery received partial stock" },
  { id: "purchase.bills", section: "pay", group: "month",
    label: { en: "Bills to match", ar: "فواتير للمطابقة" },
    status: "live", archetype: "custom", roles: ROLES, route: at("bills"),
    keywords: "three way match bill order receipt tolerance hand over " +
      "payables" },
  { id: "purchase.commitments", section: "pay", group: "month",
    label: { en: "Commitments", ar: "الالتزامات" },
    status: "live", archetype: "custom", roles: ROLES,
    route: at("commitments"),
    keywords: "commitments open orders received not billed accrual" },
  { id: "purchase.performance", section: "pay", group: "month",
    label: { en: "Supplier performance", ar: "أداء الموردين" },
    status: "live", archetype: "custom", roles: ROLES,
    route: at("performance"),
    keywords: "supplier performance on time price variance delivery" },
  { id: "purchase.settings", section: "setup", group: "data",
    label: { en: "Purchase settings", ar: "إعدادات المشتريات" },
    status: "live", archetype: "custom", roles: ["hr", "gm"],
    // Amounts (tolerances, route tiers): not the IT manager's.
    noIt: true, route: at("settings"),
    keywords: "purchase tolerances sign off route amount cost centre" },
];
