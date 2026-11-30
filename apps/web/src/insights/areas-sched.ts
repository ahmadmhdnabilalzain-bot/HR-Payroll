// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area } from "../nav/types";

/** The scheduled imports page, in Reports under "Insights". */
export const AREAS_SCHED: readonly Area[] = [
  { id: "insights.schedules", section: "reports", group: "insights",
    label: { en: "Scheduled imports", ar: "الاستيرادات المجدولة" },
    status: "live", archetype: "custom",
    roles: ["hr", "gm", "manager"], noIt: true,
    route: { section: "insights", rest: ["schedules"] },
    blurb: "Say when a run of the demo source is due, then run it " +
      "yourself. Nothing runs in the background.",
    keywords: "insights scheduled imports schedule cadence daily weekly " +
      "due run now demo source registry history" },
];
