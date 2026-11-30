// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area, AreaRoute, NavCtx } from "../nav/types";
import { engageView, waitingFor } from "./model";
import { personFor } from "../demo/time-off";

/**
 * The Engagement areas: People "Engagement" (Surveys, Survey builder,
 * Recognition wall) and Me (My surveys, Give recognition). "My surveys"
 * counts open surveys I have not answered: its own number, never part
 * of "Waiting for a decision".
 */
const HR_GM = ["hr", "gm"] as const;
const ALL = ["hr", "gm", "manager", "employee", "it"] as const;
const at = (...rest: string[]): AreaRoute => ({ section: "engage", rest });

const toAnswer = (c: NavCtx): number | null => {
  const me = personFor(c.data, c.state.role);
  const n = waitingFor(c.data, engageView(c.data, c.state), me).length;
  return n === 0 ? null : n;
};

export const AREAS: readonly Area[] = [
  { id: "engage.surveys", section: "people", group: "engage",
    label: { en: "Surveys", ar: "الاستبيانات" },
    status: "live", archetype: "LF", roles: HR_GM, route: at("surveys"),
    keywords: "engagement survey surveys results anonymous pulse team " +
      "minimum group questions" },
  { id: "engage.builder", section: "people", group: "engage",
    label: { en: "Survey builder", ar: "منشئ الاستبيانات" },
    status: "live", archetype: "custom", roles: ["hr"], route: at("builder"),
    keywords: "survey builder create questions rating choice anonymous " +
      "audience schedule open close" },
  { id: "engage.wall", section: "people", group: "engage",
    label: { en: "Recognition wall", ar: "جدار التقدير" },
    status: "live", archetype: "custom", roles: ALL, route: at("wall"),
    keywords: "recognition kudos thanks wall teamwork customer care " +
      "ownership safety learning" },
  { id: "me.engage-surveys", section: "me", group: "mine",
    label: { en: "My surveys", ar: "استبياناتي" },
    status: "live", archetype: "custom", roles: ALL, route: at("mine"),
    count: toAnswer,
    keywords: "my surveys answer engagement survey open" },
  { id: "me.engage-give", section: "me", group: "mine",
    label: { en: "Give recognition", ar: "قدّم تقديرًا" },
    status: "live", archetype: "custom", roles: ALL, route: at("give"),
    keywords: "give recognition kudos thank a colleague" },
];
