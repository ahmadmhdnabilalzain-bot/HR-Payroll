// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area } from "../nav/types";

/** The saved views page, in Reports under "Insights". */
export const AREAS_VIEWS: readonly Area[] = [
  { id: "insights.saved", section: "reports", group: "insights",
    label: { en: "Saved views", ar: "العروض المحفوظة" },
    status: "live", archetype: "custom",
    roles: ["hr", "gm", "manager"], noIt: true,
    route: { section: "insights", rest: ["saved"] },
    blurb: "Pages of insights with their settings, saved by name, " +
      "shared on request, each with its own PDF.",
    keywords: "insights saved views bookmarks share rename delete pdf " +
      "period settings website social analysis" },
];
