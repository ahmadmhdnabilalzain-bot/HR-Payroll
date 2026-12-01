// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area } from "../nav/types";

/**
 * The two navigation entries for attendance streaks: the setup page (HR
 * and the General manager) in the Setup panel, and the team leaderboard
 * (HR, the General manager and a manager) in the Time panel. Not
 * registered by module.ts: adding them to the navigation changes what HR
 * and managers see before a switch is on. See the REGISTRATION BLOCK.
 */
export const AREAS: readonly Area[] = [
  { id: "setup.streaks", section: "setup", group: "time",
    label: { en: "Attendance streaks", ar: "سلاسل الحضور" },
    status: "live", archetype: "custom", roles: ["hr", "gm"], noIt: true,
    route: { section: "streaks", rest: ["setup"] },
    keywords: "streak badge on time leaderboard gamified attendance" },
  { id: "time.streak-team", section: "time", group: "attendance",
    label: { en: "Team leaderboard", ar: "لائحة الفريق" },
    status: "live", archetype: "custom", roles: ["hr", "gm", "manager"],
    route: { section: "streaks", rest: ["team"] },
    keywords: "streak leaderboard team on time badge" },
];
