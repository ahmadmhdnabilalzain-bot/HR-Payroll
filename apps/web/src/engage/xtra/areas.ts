import type { Area, AreaRoute, NavCtx } from "../../nav/types";
import { pollPhase } from "../polls/model";
import { personFor } from "../../demo/time-off";
import { askedBy } from "./tiles";

/**
 * The navigation areas of the two extras. Every area id starts with its
 * feature id (polls. / points.) so the navigation hides it while the switch
 * is off (xtra/mirror.ts). The Setup switch area is always listed.
 */
const HR_GM = ["hr", "gm"] as const;
const ALL = ["hr", "gm", "manager", "employee", "it"] as const;
const at = (...rest: string[]): AreaRoute => ({ section: "engage", rest });

const toVote = (c: NavCtx): number | null => {
  const me = personFor(c.data, c.state.role);
  const today = c.data.people.asOf;
  const n = Object.values(c.state.xpolls.defs).filter((p) =>
    pollPhase(p, today) === "open" && askedBy(c.data, p, me) &&
    !(c.state.xpolls.voted[p.id] ?? []).includes(me)).length;
  return n === 0 ? null : n;
};

export const XTRA_AREAS: readonly Area[] = [
  { id: "xtra.setup", section: "setup", group: "people",
    label: { en: "Engagement extras", ar: "إضافات المشاركة" },
    status: "live", archetype: "custom", roles: HR_GM, noIt: true,
    route: { section: "engage-extras" },
    keywords: "engagement extras switch polls recognition points rewards" },
  { id: "polls.list", section: "people", group: "xtra",
    label: { en: "Polls", ar: "الاستطلاعات" },
    status: "live", archetype: "custom", roles: ALL, route: at("polls"),
    count: toVote,
    keywords: "poll polls vote one question anonymous results group" },
  { id: "polls.builder", section: "people", group: "xtra",
    label: { en: "Poll builder", ar: "منشئ الاستطلاعات" },
    status: "live", archetype: "custom", roles: ["hr"],
    route: at("poll-builder"),
    keywords: "poll builder create question options open close audience" },
  { id: "points.mine", section: "me", group: "xtra",
    label: { en: "My points", ar: "نقاطي" },
    status: "live", archetype: "custom", roles: ALL, route: at("points"),
    keywords: "points allowance praise balance my recognition" },
  { id: "points.redeem", section: "me", group: "xtra",
    label: { en: "Rewards", ar: "المكافآت" },
    status: "live", archetype: "custom", roles: ALL, route: at("redeem"),
    keywords: "rewards catalogue redeem points request" },
  { id: "points.rewards", section: "people", group: "xtra",
    label: { en: "Rewards catalogue", ar: "كتالوج المكافآت" },
    status: "live", archetype: "custom", roles: ["hr"],
    route: at("rewards"),
    keywords: "rewards catalogue maintain sign off decline requests" },
  { id: "points.report", section: "people", group: "xtra",
    label: { en: "Points report", ar: "تقرير النقاط" },
    status: "live", archetype: "custom", roles: ["hr", "gm", "manager"],
    route: at("points-report"),
    keywords: "points report company manager praise misuse review" },
];
