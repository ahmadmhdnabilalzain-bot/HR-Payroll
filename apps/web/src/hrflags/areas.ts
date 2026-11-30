// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area } from "../nav/types";

/** Setup, Pay: the company's pay settings. HR and the General manager
 * read and save them. */
export const AREAS: readonly Area[] = [
  { id: "setup.pay-policy", section: "setup", group: "pay",
    label: { en: "Pay settings", ar: "إعدادات الرواتب" }, status: "live",
    archetype: "ST", roles: ["hr", "gm"], noIt: true,
    route: { section: "paypolicy" },
    keywords: "cut-off day payment account policy hold manual next " +
      "month standard hours break half day unjustified absence " +
      "attendance settings" },
];
