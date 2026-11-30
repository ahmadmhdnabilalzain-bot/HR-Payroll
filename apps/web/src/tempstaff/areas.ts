// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area } from "../nav/types";

/** Time, Rosters: temp-worker staffing. HR and the General manager act;
 * a manager plans their own site; the IT manager reads the agencies and
 * the head count per day (no pay, no hours). */
export const AREAS: readonly Area[] = [
  { id: "time.tempstaff", section: "time", group: "rosters",
    label: { en: "Temp staffing", ar: "العمالة المؤقتة" }, status: "live",
    archetype: "custom", roles: ["hr", "gm", "manager", "it"],
    route: { section: "tempstaff" },
    keywords: "temp temporary agency agencies staffing worker workers " +
      "schedule week timesheet hours invoice licence licensed outsourced " +
      "contractor labour supply" },
];
