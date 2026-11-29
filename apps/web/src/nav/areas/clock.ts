// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { TEAM } from "../../time/routes";
import type { Area } from "../types";

const STAFF = ["manager", "employee"] as const;

/**
 * Employee clock-in: the clock and My attendance (Me), and the
 * Clock-in log for HR, the General manager and managers (Time). The
 * log shows a manager the team's events with the site's name only.
 */
export const AREAS: readonly Area[] = [
  { id: "me.clock", section: "me", group: "mine",
    label: { en: "Clock in and out", ar: "تسجيل الحضور والانصراف" },
    status: "live", archetype: "custom", roles: STAFF,
    route: { section: "me", rest: ["clock"] },
    keywords: "clock in out start work break finish phone photo" },
  { id: "me.attendance", section: "me", group: "mine",
    label: { en: "My attendance", ar: "حضوري" }, status: "live",
    archetype: "custom", roles: STAFF,
    route: { section: "me", rest: ["attendance"] },
    keywords: "my attendance month late overtime hours fix day" },
  { id: "time.clock-log", section: "time", group: "attendance",
    label: { en: "Clock-in log", ar: "سجل البصمات" }, status: "live",
    archetype: "custom", roles: TEAM,
    route: { section: "time-off", rest: ["clock-log"] },
    keywords: "clock photo location away flag setting retention" },
];
