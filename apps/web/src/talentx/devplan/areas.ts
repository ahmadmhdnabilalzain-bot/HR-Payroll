// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area, AreaRoute } from "../../nav/types";

/**
 * Development plans (talent extra `devplan`): one plan per person, for
 * HR, the General manager, the line manager (their reports) and the
 * employee (their own). The IT manager has none of it. The ids start
 * with `devplan.` so the switch hides them while the extra is off.
 */
const ALL_PLAN_ROLES = ["hr", "gm", "manager", "employee"] as const;
const at = (...rest: string[]): AreaRoute =>
  ({ section: "talent-devplan", rest });

export const AREAS: readonly Area[] = [
  { id: "devplan.plans", section: "people", group: "growth",
    label: { en: "Development plans", ar: "خطط التطوير" },
    status: "live", archetype: "custom", roles: ALL_PLAN_ROLES, noIt: true,
    route: at("list"),
    keywords: "development plan goals skills actions check-in sign off " +
      "growth learning mentoring stretch" },
];
