// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area } from "../../nav/types";

/**
 * Two pages in Pay, in their own group: the recurring, unit and formula
 * pay elements, and the contribution lines by days worked. Both show
 * pay, so HR and the General Manager only; never the IT seat.
 */
export const AREAS: readonly Area[] = [
  { id: "payelements.list", section: "pay", group: "recurring",
    label: { en: "Recurring and unit pay", ar: "الأجر الدوري وبالوحدة" },
    status: "live", archetype: "custom", roles: ["hr", "gm"], noIt: true,
    route: { section: "payelements", rest: [] },
    keywords: "pay elements recurring quarterly half yearly yearly " +
      "biennial unit rate per unit basic from gross air ticket travel " +
      "allowance formula earning" },
  { id: "payelements.contributions", section: "pay", group: "recurring",
    label: { en: "Contributions by days worked",
      ar: "الاشتراكات حسب أيام العمل" },
    status: "live", archetype: "custom", roles: ["hr", "gm"], noIt: true,
    route: { section: "payelements", rest: ["contributions"] },
    keywords: "pension social security contribution pro rata prorated " +
      "days worked employer employee partial month gpssa" },
];
