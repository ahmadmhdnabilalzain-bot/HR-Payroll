// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { hiringCount } from "../../recruiting/tasks";
import type { Area, AreaRoute, NavCtx } from "../types";

/**
 * Deeper recruiting (spec docs/specs/2026-11-29-recruiting.md): the
 * hub, the pipeline board, interviews, offers, reports, and referrals
 * for everyone but IT. Requisitions and the talent pool are one tap
 * from the hub (the group's tab bar stays short). Records open on the
 * shared item page. The hub's count is the page's own counter,
 * "Hiring"; it is never part of "Waiting for a decision".
 */
const OFFICE = ["hr", "gm"] as const;
const STAFF = ["hr", "gm", "manager"] as const;
const go = (...rest: string[]): AreaRoute =>
  ({ section: "people", rest: ["recruiting", ...rest] });
const hiring = (c: NavCtx): number => hiringCount(c.data, c.state);

export const AREAS: readonly Area[] = [
  { id: "people.recruiting", section: "people", group: "hiring",
    label: { en: "Recruiting", ar: "الاستقطاب" }, status: "live",
    archetype: "custom", roles: STAFF, route: go(), count: hiring,
    keywords: "recruiting recruitment hiring hub pipeline candidates " +
      "interviews scorecards offers onboarding requisition open " +
      "position job post talent pool silver medallist retention" },
  { id: "people.rec-board", section: "people", group: "hiring",
    label: { en: "Pipeline board", ar: "لوحة المرشحين" }, status: "live",
    archetype: "custom", roles: STAFF, route: go("board"),
    keywords: "pipeline board candidates stages kanban time in stage " +
      "applicants" },
  { id: "people.rec-interviews", section: "people", group: "hiring",
    label: { en: "Interviews", ar: "المقابلات" }, status: "live",
    archetype: "LF", roles: STAFF, route: go("interviews"),
    keywords: "interviews schedule scorecard feedback panel slots " +
      "reminders" },
  { id: "people.rec-offers", section: "people", group: "hiring",
    label: { en: "Recruiting offers", ar: "عروض التوظيف" },
    status: "live", archetype: "LF", roles: OFFICE, route: go("offers"),
    keywords: "offers offer letter template salary band signing chain " +
      "accept decline onboarding handoff" },
  { id: "people.rec-reports", section: "people", group: "hiring",
    label: { en: "Recruiting reports", ar: "تقارير الاستقطاب" },
    status: "live", archetype: "RP", roles: OFFICE, route: go("reports"),
    keywords: "recruiting reports analytics time to hire conversion " +
      "source effectiveness emiratisation offer acceptance" },
  { id: "requests.refer", section: "requests", group: "mine",
    label: { en: "Refer a candidate", ar: "ترشيح مرشح" }, status: "live",
    archetype: "FA", roles: ["hr", "gm", "manager", "employee"],
    route: go("referrals"),
    keywords: "refer referral candidate friend recommend bonus" },
];
