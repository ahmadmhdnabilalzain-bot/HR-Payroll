// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area, AreaRoute } from "../types";

const HR_GM = ["hr", "gm"] as const;
const papers = (...rest: string[]): AreaRoute =>
  ({ section: "people", rest: ["papers", ...rest] });

/**
 * bb6: government letters and Waiting on HR (HR's; the GM sees one
 * line), and the employee's own papers on the one expiry screen
 * (Documents expiring itself is `people.expiring` in core.ts). No
 * count here: these need action, not decisions; Home reads the
 * selectors in people/expiry/model.ts.
 */
export const AREAS: readonly Area[] = [
  { id: "people.gov-letters", section: "people", group: "papers",
    label: { en: "Government letters", ar: "المراسلات الحكومية" },
    status: "live", archetype: "LF", roles: HR_GM,
    route: papers("gov-letters"),
    keywords: "government letters notice inspection labour ministry " +
      "immigration tax authority insurance regulator reply authority" },
  { id: "people.waiting-hr", section: "people", group: "requests",
    label: { en: "Waiting on HR", ar: "بانتظار الموارد البشرية" },
    status: "live", archetype: "LF", roles: HR_GM, route: papers("waiting"),
    keywords: "waiting on hr queue staff requests profile changes help " +
      "desk letter requests overdue sla" },
  { id: "me.papers-expiring", section: "me", group: "mine",
    label: { en: "My papers", ar: "أوراقي" },
    status: "live", archetype: "LF", roles: ["manager", "employee", "it"],
    route: papers("expiring"),
    keywords: "visa labour card emirates id passport insurance expiry " +
      "renewal upload" },
];
