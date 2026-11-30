// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area, AreaRoute } from "../types";

/**
 * Job postings and the pool match (HR and the General manager), in the
 * recruiting group. The public career page (`#/careers`) is not an
 * area: it opens without a sign-in and has no company navigation.
 */
const OFFICE = ["hr", "gm"] as const;
const go = (...rest: string[]): AreaRoute =>
  ({ section: "people", rest: ["recruiting", ...rest] });

export const AREAS: readonly Area[] = [
  { id: "people.rec-postings", section: "people", group: "hiring",
    label: { en: "Job postings", ar: "إعلانات الوظائف" }, status: "live",
    archetype: "LF", roles: OFFICE, route: go("postings"),
    keywords: "job postings board post close repost demo board career " +
      "page vacancy advert publish requisition" },
  { id: "people.rec-pool-match", section: "people", group: "hiring",
    label: { en: "Pool and alumni match", ar: "مطابقة المخزون والخريجين" },
    status: "live", archetype: "custom", roles: OFFICE,
    route: go("pool-match"),
    keywords: "talent pool alumni match skills department invite to " +
      "apply former employees boomerang suggestion" },
];
