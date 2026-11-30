// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area, AreaRoute } from "../nav/types";

const at = (...rest: string[]): AreaRoute =>
  ({ section: "wfh-agent", rest });

/**
 * The work-from-home desktop agent (ATT-019): a person's own page in
 * My pages (consent, indicator, pause, the Demo agent and the
 * evidence per day), and who has agreed for HR and the General
 * manager in Time, with the retention setting. The IT manager sees
 * neither.
 */
export const AREAS: readonly Area[] = [
  { id: "me.wfh-agent", section: "me", group: "mine",
    label: { en: "Work-from-home agent", ar: "وكيل العمل من المنزل" },
    status: "live", archetype: "custom",
    roles: ["manager", "employee"], route: at("me"),
    keywords: "work from home remote desktop agent consent pause " +
      "active idle minutes indicator" },
  { id: "time.wfh-agent", section: "time", group: "attendance",
    label: { en: "Work-from-home agent", ar: "وكيل العمل من المنزل" },
    status: "live", archetype: "custom", roles: ["hr", "gm"],
    route: at("people"),
    keywords: "work from home remote desktop agent consent retention " +
      "archive evidence active idle minutes" },
];
