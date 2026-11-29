// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { reviewsToDo } from "../../people/appraisal/progress";
import { cycleViews } from "../../people/appraisal/model";
import type { Area, AreaRoute, NavCtx } from "../types";

const STAFF = ["manager", "employee"] as const;

/** Where HR and the General manager go to calibrate or sign off. */
function calibrationRoute(c: NavCtx): AreaRoute {
  const all = cycleViews(c.data, c.state);
  const hit = all.find((x) => x.stage === "calibration" ||
    x.stage === "signoff") ?? all.find((x) => x.spec.id === "cyc-2026");
  return { section: "people", rest: ["growth", "appraisals",
    hit?.spec.id ?? "cyc-2026", "calibration"] };
}

/**
 * Appraisals beyond the cycle list: the person's own appraisal, and
 * calibration with sign-off for HR and the General manager. Their
 * counts are "Reviews to do": a count of their own, never the
 * approvals inbox ("Waiting for a decision" does not move).
 */
export const AREAS: readonly Area[] = [
  { id: "me.appraisal", section: "me", group: "mine",
    label: { en: "My appraisal", ar: "تقييمي" }, status: "live",
    archetype: "RT", roles: STAFF, route: { section: "me",
      rest: ["appraisal"] },
    count: (c) => reviewsToDo(c.data, c.state, "own"),
    keywords: "appraisal self review rating result acknowledge " +
      "reviews to do" },
  { id: "people.calibration", section: "people", group: "growth",
    label: { en: "Calibration and sign-off", ar: "المعايرة والمصادقة" },
    status: "live", archetype: "custom", roles: ["hr", "gm"],
    route: calibrationRoute,
    count: (c) => reviewsToDo(c.data, c.state, "cycle") +
      reviewsToDo(c.data, c.state, "team"),
    keywords: "appraisal calibration ratings spread lock sign off share " +
      "results reviews to do" },
];
