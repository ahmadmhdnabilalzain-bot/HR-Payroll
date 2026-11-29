// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { personFor } from "../../demo/time-off";
import type { Area, NavCtx } from "../types";

const HR_GM = ["hr", "gm"] as const;
const STAFF = ["manager", "employee"] as const;
const me = (c: NavCtx): string => personFor(c.data, c.state.role);

/**
 * BB3: the org chart, the company grades and the company guidelines
 * for every role (no pay on any of them), and the grade ladder with
 * its pay bands in Setup for HR and the General manager. The org
 * chart moved here from people-team.ts when it opened to everyone.
 */
export const AREAS: readonly Area[] = [
  { id: "people.org", section: "people", group: "team",
    label: { en: "Org chart", ar: "الهيكل التنظيمي" }, status: "live",
    archetype: "custom", route: { section: "people",
      rest: ["team", "org"] },
    keywords: "P05 org organisation chart reporting line manager " +
      "hierarchy reports to who is my manager find me grade" },
  { id: "people.grades", section: "people", group: "team",
    label: { en: "Company grades", ar: "درجات الشركة" }, status: "live",
    archetype: "RP", route: { section: "people",
      rest: ["team", "grades"] },
    keywords: "grade grades level ladder 5C sub-grade starting grade " +
      "position role description responsibilities kpi" },
  { id: "setup.grades", section: "setup", group: "people",
    label: { en: "Grades and levels", ar: "الدرجات والمستويات" },
    status: "live", archetype: "RP", roles: HR_GM,
    route: { section: "setup", rest: ["structure", "grades"] },
    keywords: "grade ladder level sub-grade band starting grade " +
      "position job family" },
  { id: "me.org", section: "me", group: "mine",
    label: { en: "My reporting line", ar: "خط تبعيتي" },
    status: "live", archetype: "custom", roles: STAFF,
    route: (c) => ({ section: "people", rest: ["team", "org", me(c)] }),
    keywords: "who do I report to my manager line manager org chart " +
      "find me" },
  { id: "me.grades", section: "me", group: "mine",
    label: { en: "Company grades", ar: "درجات الشركة" }, status: "live",
    archetype: "RP", roles: STAFF,
    route: { section: "people", rest: ["team", "grades"] },
    keywords: "my grade level starting grade role description" },
  { id: "me.guidelines", section: "me", group: "mine",
    label: { en: "Company guidelines", ar: "إرشادات الشركة" },
    status: "live", archetype: "LF", roles: STAFF,
    route: { section: "me", rest: ["policies"] },
    keywords: "company guidelines handbook rules policy policies " +
      "conduct" },
];
