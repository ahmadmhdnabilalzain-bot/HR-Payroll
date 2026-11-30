// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area } from "../nav/types";
import { personFor } from "../demo/time-off";
import { unexplainedToday } from "./detect";

/** Absences and leave balances: HR acts, the General manager and the
 * line manager read (a manager sees "proof received", never the file),
 * a person reads their own. */
export const AREAS: readonly Area[] = [
  { id: "time.absences", section: "time", group: "attendance",
    label: { en: "Absences", ar: "الغياب" }, status: "live",
    archetype: "custom", roles: ["hr", "gm", "manager"],
    route: { section: "absence" },
    count: (c) => c.state.role === "hr"
      ? unexplainedToday(c.data, c.state).length : null,
    keywords: "absence absent no show did not turn up unexplained sick " +
      "proof medical certificate unauthorised record call" },
  { id: "time.leave-balances", section: "time", group: "leave",
    label: { en: "Leave entitlements", ar: "استحقاقات الإجازات" },
    status: "live", archetype: "custom", roles: ["hr", "gm", "manager"],
    route: { section: "absence", rest: ["balances"] },
    keywords: "leave balance entitlement sick maternity parental " +
      "bereavement study unpaid half pay full pay days left policy" },
  { id: "time.bradford", section: "time", group: "attendance",
    label: { en: "Bradford score", ar: "مؤشر برادفورد" }, status: "live",
    archetype: "custom", roles: ["hr", "gm"], noIt: true,
    route: { section: "absence", rest: ["bradford"] },
    keywords: "bradford score factor absence spells days sick short " +
      "repeated trigger band flag hr conversation" },
  { id: "me.absence", section: "me", group: "mine",
    label: { en: "My absences", ar: "غيابي" },
    status: "live", archetype: "custom", roles: ["employee", "manager"],
    route: (c) => ({ section: "absence", rest: ["person",
      personFor(c.data, c.state.role)] }),
    keywords: "my absence proof medical report upload leave balance " +
      "sick days left" },
];
