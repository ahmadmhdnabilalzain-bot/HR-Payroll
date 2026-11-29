// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { okrCount } from "../../okr/notes";
import type { Area } from "../types";

const ALL = ["hr", "gm", "manager", "employee", "it"] as const;
const STAFF = ["hr", "gm", "manager", "employee"] as const;
const OFFICE = ["hr", "gm"] as const;
const REVIEW = ["hr", "gm", "manager"] as const;
const at = (...rest: string[]) => ({ section: "okr" as const, rest });

/**
 * Objectives and key results (Operations, "OKRs"). Company objectives
 * are open to all staff; department ones to all but IT; a personal one
 * to the person, their line manager chain, HR and the General manager.
 * The "OKRs" count is its own number (key results of mine at risk or
 * due a check-in): it never joins "Waiting for a decision".
 */
export const AREAS: readonly Area[] = [
  { id: "okr.company", section: "time", group: "okr",
    label: { en: "Objectives", ar: "الأهداف" },
    status: "live", archetype: "custom", roles: ALL, route: at("company"),
    keywords: "okr okrs objectives key results company goals customer " +
      "service emiratisation digital adoption risk control cycle quarter" },
  { id: "okr.me", section: "time", group: "okr",
    label: { en: "My OKRs", ar: "أهدافي" },
    status: "live", archetype: "custom", roles: ALL, route: at("me"),
    keywords: "my okrs my objectives my key results draft personal" },
  { id: "okr.checkins", section: "time", group: "okr",
    label: { en: "Check-ins", ar: "تحديثات التقدم" },
    status: "live", archetype: "LF", roles: ALL, route: at("checkins"),
    count: (c) => okrCount(c.data, c.state),
    keywords: "okr check-in weekly update nudge confidence at risk due" },
  { id: "okr.departments", section: "time", group: "okr",
    label: { en: "Department objectives", ar: "أهداف الإدارات" },
    status: "live", archetype: "custom", roles: STAFF,
    route: at("departments"),
    keywords: "okr department objectives team head transparency" },
  { id: "okr.tree", section: "time", group: "okr",
    label: { en: "Alignment tree", ar: "شجرة المواءمة" },
    status: "live", archetype: "custom", roles: ALL, route: at("tree"),
    keywords: "okr alignment tree org chart lines up parent child roll up" },
  { id: "okr.dashboard", section: "time", group: "okr",
    label: { en: "OKR dashboard", ar: "لوحة الأهداف" },
    status: "live", archetype: "custom", roles: OFFICE,
    route: at("dashboard"),
    keywords: "okr dashboard general manager chairman read only at risk " +
      "departments company objectives" },
  { id: "okr.review", section: "time", group: "okr",
    label: { en: "Quarterly review", ar: "المراجعة الربعية" },
    status: "live", archetype: "custom", roles: REVIEW,
    route: at("review", "q4-2026"),
    keywords: "okr quarterly review what moved slipped decisions carry " +
      "over close cycle" },
  { id: "me.okr", section: "me", group: "mine",
    label: { en: "My OKRs", ar: "أهدافي" },
    status: "live", archetype: "custom", roles: ["manager", "employee"],
    route: at("me"),
    keywords: "my okrs objectives key results check in" },
  { id: "reports.okr", section: "reports", group: "people",
    label: { en: "OKR report", ar: "تقرير الأهداف" },
    status: "live", archetype: "RP", roles: REVIEW, route: at("report"),
    keywords: "okr report objectives key results pdf csv excel" },
];
