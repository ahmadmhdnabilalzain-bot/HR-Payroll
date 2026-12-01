// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area } from "../nav/types";

/**
 * The stage editor (spec 4). The id starts with `hireplus.stages.`, so
 * it is hidden while the switch is off. HR edits, the General manager
 * reads; nobody else is listed.
 */
export const AREAS: readonly Area[] = [
  { id: "hireplus.stages.editor", section: "people", group: "people",
    label: { en: "Hiring stages", ar: "مراحل التوظيف" }, status: "live",
    archetype: "custom", roles: ["hr", "gm"], noIt: true,
    route: { section: "hire-stages" },
    keywords: "hiring stages pipeline columns scorecard decider owner " +
      "order add rename remove requisition template job description" },
];
