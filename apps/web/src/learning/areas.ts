// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area } from "../nav/types";

const LEAD = ["hr", "gm", "manager"] as const;
const SELF = ["hr", "gm", "manager", "employee"] as const;
const at = (...rest: string[]) => ({ section: "learning" as const, rest });

/**
 * Learning. HR and the General manager see the company, a manager sees
 * their own team, an employee sees "My learning" under Me. The IT role
 * has no page here. Nothing in Learning is pay and no course has a
 * price, so Hide amounts has nothing to mask.
 */
export const AREAS: readonly Area[] = [
  { id: "learning.home", section: "people", group: "growth",
    label: { en: "Learning", ar: "التعلّم" }, status: "live",
    archetype: "custom", roles: LEAD, route: at(),
    keywords: "learning lms courses training paths assign enrol team " +
      "mandatory completion proof certificate" },
  { id: "learning.catalogue", section: "people", group: "growth",
    label: { en: "Course catalogue", ar: "كتالوج الدورات" },
    status: "live", archetype: "LF", roles: LEAD, route: at("catalogue"),
    keywords: "courses catalogue provider duration mandatory validity pass " +
      "mark" },
  { id: "learning.paths", section: "people", group: "growth",
    label: { en: "Learning paths", ar: "مسارات التعلّم" }, status: "live",
    archetype: "custom", roles: LEAD, route: at("paths"),
    keywords: "learning path ordered courses progress new joiner" },
  { id: "learning.expiring", section: "people", group: "growth",
    label: { en: "Expiring trainings", ar: "التدريبات المنتهية قريبًا" },
    status: "live", archetype: "custom", roles: LEAD, route: at("expiring"),
    keywords: "expiring mandatory training lapse renew reminder nudge 30 " +
      "60 90 days certificate" },
  { id: "me.learning", section: "me", group: "mine",
    label: { en: "My learning", ar: "تعلّمي" }, status: "live",
    archetype: "custom", roles: SELF, route: at("mine"),
    keywords: "my learning courses assigned complete proof certificate " +
      "enrol path" },
  { id: "reports.learning", section: "reports", group: "people",
    label: { en: "Learning report", ar: "تقرير التعلّم" }, status: "live",
    archetype: "RP", roles: LEAD, route: at("reports"),
    blurb: "Who has completed which course, by department, what is " +
      "overdue and what lapses soon.",
    keywords: "learning report completion course department overdue " +
      "expiring pdf csv excel" },
];
