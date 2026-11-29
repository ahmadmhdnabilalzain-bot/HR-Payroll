// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area } from "../types";

const OFFICE = ["hr", "gm"] as const;
const EMPLOYEE = ["employee"] as const;
const TEAM = ["hr", "gm", "manager"] as const;
const at = (...rest: string[]) => ({ section: "intel-pay" as const, rest });

/**
 * Pay intelligence (docs/specs/2026-11-29-intel-pay.md). Every page
 * checks the role itself (intel/pay/access.ts); the IT manager sees
 * none of it. The Pay section is for HR and the General manager; an
 * employee's own pages are under Me. The finance officer seat gets the
 * liability ticker and the recurring finder through nav/seats.ts.
 */
export const AREAS: readonly Area[] = [
  { id: "ip.liability", section: "pay", group: "owed",
    label: { en: "Liability ticker", ar: "عداد الالتزامات" },
    status: "live", archetype: "custom", roles: OFFICE, noIt: true,
    route: at("liability"),
    keywords: "gratuity end of service unused leave liability ticker " +
      "forecast cash flow earmark accrual method" },
  { id: "ip.wps", section: "pay", group: "month",
    label: { en: "File check", ar: "فحص الملف" },
    status: "live", archetype: "custom", roles: OFFICE, noIt: true,
    route: at("wps"),
    keywords: "salary file bank file wps sif pre-flight check iban " +
      "routing amount fix proposal re-check bank rules" },
  { id: "ip.recurring", section: "pay", group: "month",
    label: { en: "Recurring charges", ar: "المصروفات المتكررة" },
    status: "live", archetype: "custom", roles: OFFICE, noIt: true,
    route: at("recurring"),
    keywords: "recurring charges subscriptions licences shadow card fuel " +
      "retainer bank fee duplicate price jump leaver" },
  { id: "ip.holdback", section: "pay", group: "changes",
    label: { en: "Commission hold-back", ar: "حجز العمولة" },
    status: "live", archetype: "custom", roles: OFFICE, noIt: true,
    route: at("holdback"),
    keywords: "commission hold back held until client pays release " +
      "clawback cancelled sale statement" },
  { id: "ip.slider", section: "pay", group: "changes",
    label: { en: "Compensation slider", ar: "منزلق التعويضات" },
    status: "live", archetype: "custom", roles: OFFICE, noIt: true,
    route: at("slider"),
    keywords: "compensation slider trade cash leave days allowance " +
      "medical tier education stipend renewal review proposal" },
  { id: "ip.travel", section: "pay", group: "changes",
    label: { en: "Business travel", ar: "السفر للعمل" },
    status: "live", archetype: "custom", roles: OFFICE, noIt: true,
    route: at("travel"),
    keywords: "business travel per diem trip destination rate expense " +
      "draft attendance" },
  { id: "ip.dependants", section: "people", group: "papers",
    label: { en: "Dependants", ar: "المعالون" },
    status: "live", archetype: "custom", roles: OFFICE, noIt: true,
    route: at("dependants"),
    keywords: "dependants family spouse children visa emirates id school " +
      "allowance air ticket claim renewal sponsor" },
  { id: "ip.lattice", section: "people", group: "growth",
    label: { en: "Career lattice", ar: "المسار الوظيفي" },
    status: "live", archetype: "custom", roles: TEAM, noIt: true,
    route: at("lattice"),
    keywords: "career lattice next grade promotion skills competencies " +
      "role profile gratuity estimate team" },
  { id: "ip.me-holdback", section: "me", group: "mine",
    label: { en: "Held commission", ar: "العمولة المحجوزة" },
    status: "live", archetype: "custom", roles: EMPLOYEE, noIt: true,
    route: at("holdback"),
    keywords: "my commission held until client pays released" },
  { id: "ip.me-slider", section: "me", group: "mine",
    label: { en: "Pay trade-off", ar: "مبادلة الراتب" },
    status: "live", archetype: "custom", roles: EMPLOYEE, noIt: true,
    route: at("slider"),
    keywords: "my compensation slider trade cash leave allowance medical " +
      "education proposal" },
  { id: "ip.me-lattice", section: "me", group: "mine",
    label: { en: "My career lattice", ar: "مساري الوظيفي" },
    status: "live", archetype: "custom", roles: EMPLOYEE, noIt: true,
    route: at("lattice"),
    keywords: "my career next grades skills gratuity estimate" },
  { id: "ip.me-family", section: "me", group: "mine",
    label: { en: "My family", ar: "عائلتي" },
    status: "live", archetype: "custom", roles: EMPLOYEE, noIt: true,
    route: at("dependants"),
    keywords: "my dependants family visa school allowance air ticket " +
      "claim" },
  { id: "ip.me-travel", section: "me", group: "mine",
    label: { en: "My business trips", ar: "رحلاتي" },
    status: "live", archetype: "custom", roles: EMPLOYEE, noIt: true,
    route: at("travel"),
    keywords: "my business travel per diem trip" },
  { id: "ip.settings", section: "setup", group: "pay",
    label: { en: "Pay intelligence settings",
      ar: "إعدادات ذكاء الرواتب" },
    status: "live", archetype: "ST", roles: OFFICE, noIt: true,
    route: at("settings"),
    keywords: "accrual method earmark wps hold-back price jump renewal " +
      "per diem settings" },
];
