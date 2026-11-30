// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area } from "../nav/types";

/** Time, Staffing: days below the minimum (HR, the GM, managers for
 * their own department). Setup: the minimums (HR and the GM). No pay is
 * shown on either page, and the IT manager has neither. */
export const AREAS: readonly Area[] = [
  { id: "time.staffing", section: "time", group: "rosters",
    label: { en: "Staffing", ar: "التوظيف بالحد الأدنى" }, status: "live",
    archetype: "custom", roles: ["hr", "gm", "manager"],
    route: { section: "staffing" },
    keywords: "staffing minimum below minimum short cover on duty " +
      "leave roster department shortfall coverage" },
  { id: "setup.staffing", section: "setup", group: "time",
    label: { en: "Staffing minimums", ar: "الحد الأدنى للتوظيف" },
    status: "live", archetype: "ST", roles: ["hr", "gm"], noIt: true,
    route: { section: "staffing", rest: ["setup"] },
    keywords: "staffing minimum on duty department role setup version " +
      "switch on cover" },
];
