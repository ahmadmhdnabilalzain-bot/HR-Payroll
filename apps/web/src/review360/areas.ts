// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { cycleViews } from "../people/appraisal/model";
import type { Area, AreaRoute, NavCtx } from "../nav/types";
import { personFor } from "../demo/time-off";
import { cyclesOf, requestsFor } from "./view";
import { sourceFor } from "./source";

const pending = (c: NavCtx): number => requestsFor(cyclesOf(
  sourceFor(c.data, c.state)), personFor(c.data, c.state.role))
  .filter((r) => !r.done).length;

/** Where the nine-box lives: the calibration tab for HR and the GM
 * (the cycle in calibration or sign-off first), a page for managers. */
function nineRoute(c: NavCtx): AreaRoute {
  const all = cycleViews(c.data, c.state);
  const hit = all.find((x) => x.stage === "calibration" ||
    x.stage === "signoff") ?? all.find((x) => x.spec.id === "cyc-2026");
  const id = hit?.spec.id ?? "cyc-2026";
  return c.state.role === "manager" ? { section: "review360",
    rest: ["ninebox", id] } : { section: "people", rest: ["growth",
    "appraisals", id, "nine-box"] };
}

/** My own 360 result: the first cycle that has me as a subject. */
function resultRoute(c: NavCtx): AreaRoute {
  const me = personFor(c.data, c.state.role);
  const hit = cyclesOf(sourceFor(c.data, c.state)).find((x) =>
    x.subjects.some((v) => v.subjectId === me));
  return hit === undefined ? { section: "review360", rest: ["requests"] }
    : { section: "review360", rest: ["subject", hit.id, me] };
}

/**
 * Under Performance (the appraisals group, People > Growth): the 360
 * cycles and the nine-box; under Me: the requests for my feedback and
 * my own 360 result. A count is feedback still to give, never the
 * approvals inbox ("Waiting for a decision" does not move).
 */
export const AREAS: readonly Area[] = [
  { id: "people.review360", section: "people", group: "growth",
    label: { en: "360 feedback", ar: "تقييم 360" }, status: "live",
    archetype: "custom", roles: ["hr", "gm", "manager"],
    route: { section: "review360" },
    keywords: "360 feedback raters peers direct reports anonymous " +
      "minimum raters release results" },
  { id: "people.ninebox", section: "people", group: "growth",
    label: { en: "Nine-box", ar: "مصفوفة التسعة مربعات" },
    status: "live", archetype: "custom", roles: ["hr", "gm", "manager"],
    route: nineRoute,
    keywords: "nine box 9 box grid performance potential talent " +
      "calibration succession" },
  { id: "me.feedback-requests", section: "me", group: "mine",
    label: { en: "My feedback requests", ar: "طلبات الملاحظات لدي" },
    status: "live", archetype: "custom",
    roles: ["hr", "gm", "manager", "employee"],
    route: { section: "review360", rest: ["requests"] }, count: pending,
    keywords: "360 feedback requests give feedback colleague rate" },
  { id: "me.360-result", section: "me", group: "mine",
    label: { en: "My 360 result", ar: "نتيجة تقييم 360 الخاصة بي" },
    status: "live", archetype: "custom", roles: ["manager", "employee"],
    route: resultRoute,
    keywords: "360 feedback my result released colleagues" },
];
