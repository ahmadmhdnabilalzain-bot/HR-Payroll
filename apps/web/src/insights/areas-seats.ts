// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area } from "../nav/types";

const OFFICE = ["hr", "gm", "manager"] as const;
const at = (...rest: string[]) => ({ section: "insights" as const, rest });

/** Seat permissions and the privacy page, in Reports under Insights. */
export const AREAS_SEATS: readonly Area[] = [
  { id: "insights.access", section: "reports", group: "insights",
    label: { en: "Seat permissions", ar: "صلاحيات المقاعد" },
    status: "live", archetype: "custom", roles: OFFICE, noIt: true,
    route: at("access"),
    blurb: "Which seats may open website and social media insights, " +
      "import data, take reports and set alerts. The General manager " +
      "changes it.",
    keywords: "insights access seats permissions matrix general manager " +
      "hr manager grant revoke reset who can open capabilities" },
  { id: "insights.privacy", section: "reports", group: "insights",
    label: { en: "Privacy and data", ar: "الخصوصية والبيانات" },
    status: "live", archetype: "custom", roles: OFFICE, noIt: true,
    route: at("privacy"),
    blurb: "What Insights stores, what it never stores, where it lives, " +
      "who can read it and how to clear it.",
    keywords: "insights privacy data stored never collected clear " +
      "remove retention company accounts no tracking cookies" },
];
