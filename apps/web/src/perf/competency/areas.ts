// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area, AreaRoute, NavCtx } from "../../nav/types";

const ALL = ["hr", "gm", "manager", "employee"] as const;
const HR_GM = ["hr", "gm"] as const;
const LEAD = ["hr", "gm", "manager"] as const;

const framework: AreaRoute = { section: "perf-competency" };
const assess: AreaRoute = { section: "perf-competency", rest: ["assess"] };
const gaps: AreaRoute = { section: "perf-competency", rest: ["gaps"] };

/** The three pages of the competency framework (Growth, People). Each is
 * hidden while the feature's switch is off (perf/switches/mirror.ts). */
export const AREAS: readonly Area[] = [
  { id: "competency.framework", section: "people", group: "growth",
    label: { en: "Competency framework", ar: "إطار الكفاءات" },
    status: "live", archetype: "custom", roles: HR_GM,
    route: framework,
    keywords: "competencies levels behaviours job families grades " +
      "expected level framework" },
  { id: "competency.assess", section: "people", group: "growth",
    label: { en: "Competency assessments", ar: "تقييمات " +
      "الكفاءات" },
    status: "live", archetype: "custom", roles: ALL,
    route: (c: NavCtx) => c.state.role === "hr" || c.state.role === "gm"
      ? gaps : assess,
    keywords: "competency self assessment manager assessment levels" },
  { id: "competency.gaps", section: "people", group: "growth",
    label: { en: "Competency gaps", ar: "فجوات الكفاءات" },
    status: "live", archetype: "custom", roles: LEAD, route: gaps,
    keywords: "competency gap team expected level average" },
];
