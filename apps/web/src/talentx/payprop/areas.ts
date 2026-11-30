// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area, AreaRoute } from "../../nav/types";

/**
 * Performance pay proposals (talent extra `payprop`): proposals by
 * cycle with the pool bar, the rating table and pool settings, and a
 * report. HR and the General manager only: it shows pay, so the IT
 * manager has none of it. Hidden while the switch is off (the area ids
 * start with `payprop.`, see talentx/switch/mirror.ts).
 */
const HR_GM = ["hr", "gm"] as const;
const at = (...rest: string[]): AreaRoute =>
  ({ section: "talent-payprop", rest });

export const AREAS: readonly Area[] = [
  { id: "payprop.proposals", section: "pay", group: "changes",
    label: { en: "Pay proposals", ar: "مقترحات الأجر" },
    status: "live", archetype: "LF", roles: HR_GM, noIt: true,
    route: at("proposals"),
    keywords: "pay proposal performance rating increment percent " +
      "budget pool sign off revision appraisal calibration" },
  { id: "payprop.table", section: "setup", group: "pay",
    label: { en: "Pay proposal table", ar: "جدول مقترحات الأجر" },
    status: "live", archetype: "ST", roles: HR_GM, noIt: true,
    route: at("table"),
    keywords: "rating to percent table band increment budget pool " +
      "pay proposal settings" },
  { id: "payprop.report", section: "reports", group: "pay",
    label: { en: "Pay proposal report", ar: "تقرير مقترحات الأجر" },
    status: "live", archetype: "RP", roles: HR_GM, noIt: true,
    route: at("report"),
    blurb: "How much do the proposals add to the monthly basics, and " +
      "how does that sit against the pool?",
    keywords: "pay proposal report pool increment rating band" },
];
