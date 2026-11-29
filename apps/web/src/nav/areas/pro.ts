// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area } from "../types";

const HR_GM = ["hr", "gm"] as const;

/**
 * The PRO desk: the papers HR shared with the external PRO (People,
 * Documents and visas) and the assigned firm (Setup). Needs action,
 * not decisions: no count, so nothing here feeds "Waiting for a
 * decision". The PRO's own page (`#/pro/<token>`) is not an area: it
 * opens from a link and has no company navigation.
 */
export const AREAS: readonly Area[] = [
  { id: "people.pro-cases", section: "people", group: "papers",
    label: { en: "PRO cases", ar: "قضايا مندوب المعاملات" },
    status: "live", archetype: "LF", roles: HR_GM,
    route: { section: "people", rest: ["papers", "pro"] },
    keywords: "pro public relations officer government paperwork visa " +
      "emirates id labour card renewal quotation invoice share" },
  { id: "setup.pro", section: "setup", group: "people",
    label: { en: "PRO", ar: "مندوب المعاملات" },
    status: "live", archetype: "ST", roles: HR_GM, noIt: true,
    route: { section: "setup", rest: ["pro"] },
    keywords: "pro public relations officer assigned firm contact email " +
      "government paperwork" },
];
