// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area } from "../types";

const HR_GM = ["hr", "gm"] as const;
const route = { section: "pay-run" as const, rest: ["recon"] };

/**
 * Bank reconciliation: what the payroll says should have been paid,
 * against the payroll bank's statement. HR prepares, the General manager signs
 * off. No count: sign off is not a decision in the approvals inbox,
 * so "Waiting for a decision" never moves.
 */
export const AREAS: readonly Area[] = [
  { id: "pay.recon", section: "pay", group: "month",
    label: { en: "Bank reconciliation", ar: "مطابقة الحساب البنكي" },
    status: "live", archetype: "custom", roles: HR_GM, route,
    keywords: "bank reconciliation statement match exceptions returned " +
      "credit duplicate bank charge sign off wps confirmation" },
  { id: "reports.recon", section: "reports", group: "pay",
    label: { en: "Bank reconciliation statement",
      ar: "كشف مطابقة الحساب البنكي" },
    status: "live", archetype: "RP", roles: HR_GM, route,
    keywords: "bank reconciliation statement pdf csv payroll against bank" },
];

export const RECON_BLURBS: Readonly<Record<string, string>> = {
  "reports.recon": "Did the bank pay what the payroll said, and what is " +
    "left to explain?",
};
