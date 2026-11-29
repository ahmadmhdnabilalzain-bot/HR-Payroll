// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area } from "../types";

const OFFICE = ["hr", "gm"] as const;
const WITH_EMPLOYEE = ["hr", "gm", "employee"] as const;
const at = (...rest: string[]) => ({ section: "intel-pay" as const, rest });

/**
 * Pay intelligence (docs/specs/2026-11-29-intel-pay.md). Every page
 * checks the role itself (intel/pay/access.ts); the IT manager sees
 * none of it. The finance officer seat gets the liability ticker and
 * the recurring finder through nav/seats.ts.
 */
export const AREAS: readonly Area[] = [
  { id: "ip.liability", section: "pay", group: "owed",
    label: { en: "Liability ticker", ar: "عداد الالتزامات" },
    status: "live", archetype: "custom", roles: OFFICE, noIt: true,
    route: at("liability"),
    keywords: "gratuity end of service unused leave liability ticker " +
      "forecast cash flow earmark accrual method" },
  { id: "ip.wps", section: "pay", group: "month",
    label: { en: "File check before the bank",
      ar: "فحص الملف قبل البنك" },
    status: "live", archetype: "custom", roles: OFFICE, noIt: true,
    route: at("wps"),
    keywords: "salary file bank file wps sif pre-flight check iban " +
      "routing amount fix proposal re-check bank rules" },
  { id: "ip.holdback", section: "pay", group: "changes",
    label: { en: "Commission hold-back", ar: "حجز العمولة" },
    status: "live", archetype: "custom", roles: WITH_EMPLOYEE, noIt: true,
    route: at("holdback"),
    keywords: "commission hold back held until client pays release " +
      "clawback cancelled sale statement" },
  { id: "ip.settings", section: "setup", group: "pay",
    label: { en: "Pay intelligence settings",
      ar: "إعدادات ذكاء الرواتب" },
    status: "live", archetype: "ST", roles: OFFICE, noIt: true,
    route: at("settings"),
    keywords: "accrual method earmark wps hold-back price jump renewal " +
      "per diem settings" },
];
