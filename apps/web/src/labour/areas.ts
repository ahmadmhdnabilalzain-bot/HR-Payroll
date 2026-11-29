// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area, AreaRoute, NavCtx } from "../nav/types";
import { viewerOf } from "../desk/ctx";
import { crewsFor } from "./model";

/**
 * The labour module's places (`labour`, a module for a small or
 * medium company with crews on site): the crews, the papers of the
 * people in them and the company's list of trades. HR and the General
 * manager open all three; a line manager opens crews and papers for
 * their own crews. The IT manager, employees and a read-only seat see
 * none of it.
 */
const HR_GM = ["hr", "gm"] as const;
const at = (...rest: string[]): AreaRoute => ({ section: "labour", rest });

/** Papers ended or ending that no one has booked for renewal. */
const toBook = (c: NavCtx): number | null => {
  const n = crewsFor({ d: c.data, s: c.state }, viewerOf(c.data, c.state))
    .reduce((k, x) => k + x.toBook.length, 0);
  return n === 0 ? null : n;
};

export const AREAS: readonly Area[] = [
  { id: "labour.crews", section: "people", group: "team",
    label: { en: "Site crews", ar: "فرق الموقع" },
    status: "live", archetype: "LF", roles: ["hr", "gm", "manager"],
    route: at("crews"),
    keywords: "site crews gang foreman lead workers yard labour team " +
      "move worker construction" },
  { id: "labour.papers", section: "people", group: "compliance",
    label: { en: "Crew papers", ar: "أوراق الفرق" },
    status: "live", archetype: "LF", roles: ["hr", "gm", "manager"],
    route: at("papers"), count: toBook,
    keywords: "crew papers labour card residence visa emirates id " +
      "passport medical ending ended renewal book task workers site" },
  { id: "labour.trades", section: "setup", group: "people",
    label: { en: "Trades", ar: "المهن" },
    status: "live", archetype: "ST", roles: HR_GM, noIt: true,
    route: at("trades"),
    keywords: "trades carpenter mason welder steel fixer rigger plant " +
      "operator electrician plumber job family labour site" },
  { id: "labour.report", section: "reports", group: "people",
    label: { en: "Crews report", ar: "تقرير الفرق" },
    status: "live", archetype: "RP", roles: HR_GM, noIt: true,
    route: at("report"),
    blurb: "Which crews have papers ended or ending, and which trades " +
      "have only one person?",
    keywords: "crews report papers ending trades one person cover site" },
];
