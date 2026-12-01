// NEEDS NATIVE REVIEW: the Arabic label is authored by Claude.
import type { Area } from "../nav/types";

/**
 * The candidate tags screen (`#/people/recruiting/tags`). Its id starts
 * with `hireplus.tags.`, so it is hidden while the switch is off. HR
 * edits tags; the General manager and a manager search and see the
 * candidates they may open. Employees and IT have no route to it.
 */
export const AREAS: readonly Area[] = [
  { id: "hireplus.tags.list", section: "people", group: "people",
    label: { en: "Candidate tags", ar: "وسوم المرشحين" }, status: "live",
    archetype: "LF", roles: ["hr", "gm", "manager"],
    route: { section: "people", rest: ["recruiting", "tags"] },
    keywords: "candidate tags labels group search saved searches filter " +
      "stage candidates recruiting" },
];
