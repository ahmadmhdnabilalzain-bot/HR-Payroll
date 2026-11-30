// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area } from "../nav/types";

/**
 * Project billing: the projects and their billable hours and the draft
 * invoice records live in Time, for HR, the General manager and managers
 * (a manager reads; HR and the General manager hand records over). A
 * person reads their own project hours in My pages. The IT manager sees
 * none of it (it holds rates and values).
 */
export const AREAS: readonly Area[] = [
  { id: "time.billing", section: "time", group: "billing",
    label: { en: "Project billing", ar: "فوترة المشاريع" },
    status: "live", archetype: "custom",
    roles: ["hr", "gm", "manager"], route: { section: "billing" },
    keywords: "project billing billable hours client rate timesheet " +
      "budget invoice draft consulting utilisation" },
  { id: "time.billing-drafts", section: "time", group: "billing",
    label: { en: "Draft invoice records", ar: "سجلات مسودات الفواتير" },
    status: "live", archetype: "custom",
    roles: ["hr", "gm", "manager"],
    route: { section: "billing", rest: ["drafts"] },
    keywords: "draft invoice record hand to finance handoff client " +
      "project period withdraw" },
  { id: "me.project-hours", section: "me", group: "mine",
    label: { en: "My project hours", ar: "ساعات مشاريعي" },
    status: "live", archetype: "custom",
    roles: ["employee", "hr", "gm", "manager"],
    route: { section: "billing", rest: ["mine"] },
    keywords: "my project hours timesheet client billable log hours" },
];
