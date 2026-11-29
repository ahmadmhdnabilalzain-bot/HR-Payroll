// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area, AreaRoute, NavCtx } from "../nav/types";
import { roleIds, roleRows } from "./source";

/**
 * The regulated-role register (insurer module `regulated-roles`): the
 * roles the company lists, who holds each and whether a record is on
 * file. HR keeps it and the General manager signs a record off as
 * complete as entered; the IT manager, managers and employees do not
 * see the list (a holder opens only their own record).
 */
const HR_GM = ["hr", "gm"] as const;
const at = (...rest: string[]): AreaRoute =>
  ({ section: "regulated-roles", rest });

/** Records missing or ending soon: the work in this register. */
const open = (c: NavCtx): number | null => {
  const n = roleRows(c.data.payCalendar().asOf, roleIds(c.state))
    .filter((r) => r.state !== "on-file").length;
  return n === 0 ? null : n;
};

export const AREAS: readonly Area[] = [
  { id: "regroles.register", section: "people", group: "compliance",
    label: { en: "Regulated roles", ar: "الأدوار الخاضعة للتنظيم" },
    status: "live", archetype: "LF", roles: HR_GM, route: at("register"),
    count: open,
    keywords: "regulated role register licence authorisation record " +
      "reference expiry head of compliance risk audit finance insurer" },
  { id: "regroles.list", section: "setup", group: "people",
    label: { en: "Regulated role list", ar: "قائمة الأدوار الخاضعة للتنظيم" },
    status: "live", archetype: "ST", roles: HR_GM, noIt: true,
    route: at("list"),
    keywords: "regulated roles list add remove setup register insurer" },
  { id: "regroles.report", section: "reports", group: "people",
    label: { en: "Roles report", ar: "تقرير الأدوار" },
    status: "live", archetype: "RP", roles: HR_GM, route: at("report"),
    blurb: "Which listed roles have a record on file, which are missing " +
      "one and which records end soon?",
    keywords: "regulated roles report record expiry missing" },
];
