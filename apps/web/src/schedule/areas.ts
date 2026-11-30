// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area } from "../nav/types";

const SCHEDULERS = ["hr", "gm", "manager"] as const;
const at = (...rest: string[]) => ({ section: "schedule" as const, rest });

/**
 * The scheduled reports' two pages, in Reports under "Analysis and
 * trail". HR and the General manager manage every schedule; a manager
 * sees and manages their own; an employee and the IT manager have none
 * (the route guard refuses them, so search never offers the page).
 */
export const AREAS: readonly Area[] = [
  { id: "schedule.list", section: "reports", group: "analysis",
    label: { en: "Scheduled reports", ar: "التقارير المجدولة" },
    status: "live", archetype: "custom", roles: SCHEDULERS, route: at("list"),
    blurb: "Which reports are made on a rhythm, for whom, and when is " +
      "the next run?",
    keywords: "schedule scheduled reports daily weekly monthly recurring " +
      "send inbox recipients pause resume" },
  { id: "schedule.log", section: "reports", group: "analysis",
    label: { en: "Report run log", ar: "سجل تشغيل التقارير" },
    status: "live", archetype: "custom", roles: SCHEDULERS,
    route: at("log"),
    blurb: "When did each scheduled report run, and how did it go?",
    keywords: "schedule run log queued in-app inbox history runs" },
];
