// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area } from "../nav/types";

/** The alert rules page, in Reports under "Insights". */
export const AREAS_RULES: readonly Area[] = [
  { id: "insights.alerts", section: "reports", group: "insights",
    label: { en: "Alert rules", ar: "قواعد التنبيه" },
    status: "live", archetype: "custom",
    roles: ["hr", "gm", "manager"], noIt: true,
    route: { section: "insights", rest: ["alerts"] },
    blurb: "Alert rules on the weekly website and social figures. " +
      "Alerts reach the in-app inbox of the seats named, nowhere else.",
    keywords: "insights alerts alert rules threshold below above falls " +
      "rises week inbox notify visits reach engagement rate spend" },
];
