// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area } from "../../nav/types";

const HR_GM = ["hr", "gm"] as const;
const REPORT = ["hr", "gm", "manager"] as const;
const EVERYONE = ["hr", "gm", "manager", "employee"] as const;

/** The core values: the list (everyone reads it), the report (HR, the
 * General manager and managers) and the Setup entry that edits it. */
export const AREAS: readonly Area[] = [
  { id: "values.list", section: "people", group: "engage",
    label: { en: "Core values", ar: "القيم الأساسية" },
    status: "live", archetype: "custom", roles: EVERYONE,
    route: { section: "perf-values" },
    keywords: "core values behaviours recognition feedback company values" },
  { id: "values.report", section: "people", group: "engage",
    label: { en: "Values report", ar: "تقرير القيم" },
    status: "live", archetype: "custom", roles: REPORT,
    route: { section: "perf-values", rest: ["report"] },
    keywords: "values report feedback counts by team recognition" },
  { id: "values.setup", section: "setup", group: "people",
    label: { en: "Core values", ar: "القيم الأساسية" },
    status: "live", archetype: "custom", roles: HR_GM,
    route: { section: "perf-values", rest: ["manage"] },
    keywords: "core values add edit remove behaviours setup" },
];
