// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area, AreaRoute } from "../../nav/types";

/**
 * Succession and talent pools (talent extra `succession`): critical
 * roles and bench strength, talent pools and a report. HR and the
 * General manager only; the IT manager has none of it (it shows people
 * records). The ids start with `succession.` so the switch hides them.
 */
const HR_GM = ["hr", "gm"] as const;
const at = (...rest: string[]): AreaRoute =>
  ({ section: "talent-succession", rest });

export const AREAS: readonly Area[] = [
  { id: "succession.map", section: "people", group: "growth",
    label: { en: "Succession", ar: "التعاقب" },
    status: "live", archetype: "custom", roles: HR_GM, noIt: true,
    route: at("map"),
    keywords: "succession critical role successor bench strength " +
      "readiness vacancy risk talent" },
  { id: "succession.pools", section: "people", group: "growth",
    label: { en: "Talent pools", ar: "مجموعات المواهب" },
    status: "live", archetype: "custom", roles: HR_GM, noIt: true,
    route: at("pools"),
    keywords: "talent pool future leaders members high potential " +
      "succession" },
  { id: "succession.report", section: "reports", group: "people",
    label: { en: "Succession report", ar: "تقرير التعاقب" },
    status: "live", archetype: "RP", roles: HR_GM, noIt: true,
    route: at("report"),
    blurb: "Which critical roles have no ready successor, and how " +
      "strong is the bench for each?",
    keywords: "succession report critical roles bench gaps csv" },
];
