// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { HR_ONLY, MANAGER_ONLY, TEAM } from "../../time/routes";
import type { Area } from "../types";

const STAFF = ["manager", "employee"] as const;

/**
 * Employee attendance logging: the clock and My attendance (Me), and the
 * Attendance log for HR, the General manager and managers (Time). The
 * log shows a manager the team's events with the site's name only.
 */
export const AREAS: readonly Area[] = [
  { id: "me.clock", section: "me", group: "mine",
    label: { en: "Log attendance", ar: "تسجيل الحضور" },
    status: "live", archetype: "custom", roles: STAFF,
    route: { section: "me", rest: ["clock"] },
    keywords: "log attendance clock check in out start work break finish " +
      "phone photo" },
  { id: "me.attendance", section: "me", group: "mine",
    label: { en: "My attendance", ar: "حضوري" }, status: "live",
    archetype: "custom", roles: STAFF,
    route: { section: "me", rest: ["attendance"] },
    keywords: "my attendance month late overtime hours fix day" },
  { id: "time.clock-log", section: "time", group: "attendance",
    label: { en: "Attendance log", ar: "سجل البصمات" }, status: "live",
    archetype: "custom", roles: TEAM,
    route: { section: "time-off", rest: ["clock-log"] },
    keywords: "clock photo location away flag setting retention" },
  { id: "time.work-sites", section: "time", group: "attendance",
    label: { en: "Work sites", ar: "مواقع العمل" },
    status: "live", archetype: "custom", roles: HR_ONLY,
    route: { section: "time-off", rest: ["work-sites"] },
    keywords: "work sites geofence site area radius rule outside demo " +
      "location clock" },
  { id: "time.geofence-review", section: "time", group: "attendance",
    label: { en: "Outside clock-ins", ar: "حضور خارج الموقع" },
    status: "live", archetype: "custom", roles: MANAGER_ONLY,
    route: { section: "time-off", rest: ["geofence-review"] },
    keywords: "geofence review outside clock-in looks right query team " +
      "manager" },
];
