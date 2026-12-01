// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area } from "../nav/types";

/** The catalogue and the company report (B3-P3). Both are HR and the
 * General manager only; `noIt` stops the IT manager inheriting them. */
const ROLES = ["hr", "gm"] as const;

export const AREAS: readonly Area[] = [
  { id: "benefits.catalogue", section: "setup", group: "people",
    label: { en: "Benefits and perks", ar: "المزايا والمنافع" },
    status: "live", archetype: "custom", roles: ROLES, noIt: true,
    route: { section: "benefits", rest: ["catalogue"] },
    keywords: "benefits perks catalogue allowance insurance grade " +
      "eligibility frequency" },
  { id: "benefits.report", section: "setup", group: "people",
    label: { en: "Benefits report", ar: "تقرير المزايا" },
    status: "live", archetype: "custom", roles: ROLES, noIt: true,
    route: { section: "benefits", rest: ["report"] },
    keywords: "benefits perks report cost headcount company total" },
];
