// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { TEAM, WATCH } from "../../time/routes";
import type { Area } from "../types";

const at = (rest: string[]) => ({ section: "time-off" as const, rest });

/**
 * bb4, Operations (the bar word that was Time): what everyone is doing
 * today, their shifts and their tasks. Routes are stable (DEMO.md,
 * "Shared task list, schedules and today"). Messages is bb5's: it
 * turns live when their screen lands.
 */
export const AREAS: readonly Area[] = [
  { id: "ops.attendance", section: "time", group: "today",
    label: { en: "Attendance today", ar: "الحضور اليوم" }, status: "live",
    archetype: "custom", roles: WATCH, route: at(["today"]),
    keywords: "attendance board who is in present late absent on leave " +
      "remote missing punch exceptions" },
  { id: "ops.team-today", section: "time", group: "today",
    label: { en: "Team today", ar: "الفريق اليوم" }, status: "live",
    archetype: "custom", roles: TEAM, route: at(["team-today"]),
    keywords: "what everyone is doing today tasks deadlines overdue " +
      "due today staff board general manager" },
  { id: "ops.tasks", section: "time", group: "today",
    label: { en: "Tasks", ar: "المهام" }, status: "live", archetype: "LF",
    roles: TEAM, route: at(["tasks"]),
    keywords: "company tasks assign task deadline to do overdue" },
  { id: "ops.my-tasks", section: "time", group: "today",
    label: { en: "My tasks", ar: "مهامي" }, status: "live",
    archetype: "LF", route: { section: "me", rest: ["tasks"] },
    keywords: "my tasks to do deadline due mark done" },
  { id: "ops.messages", section: "time", group: "today",
    label: { en: "Messages", ar: "الرسائل" }, status: "planned",
    archetype: "custom", route: { section: "home", rest: ["messages"] },
    keywords: "messages chat" },
  { id: "ops.announcements", section: "time", group: "today",
    label: { en: "Announcements", ar: "الإعلانات" }, status: "live",
    archetype: "LF", route: { section: "home", rest: ["notices"] },
    keywords: "announcements notices news company" },
  { id: "ops.schedules", section: "time", group: "rosters",
    label: { en: "Schedules", ar: "جداول الدوام" }, status: "live",
    archetype: "custom", roles: TEAM, route: at(["schedules"]),
    keywords: "staff schedules shifts week rota roster swap cover " +
      "publish day late night off" },
  { id: "ops.my-schedule", section: "time", group: "rosters",
    label: { en: "My schedule", ar: "جدولي" }, status: "live",
    archetype: "custom", route: { section: "me", rest: ["schedule"] },
    keywords: "my schedule my shifts this week next week swap" },
];
