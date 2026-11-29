// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area } from "../types";

const at = (rest: string[]) => ({ section: "time-off" as const,
  rest: ["shifts", ...rest] });

/**
 * Shifts and branch pay (docs/specs/2026-11-29-shifts-branches.md):
 * rosters per branch with coverage rules, open shifts and swaps, and the
 * October pay run seen branch by branch. No count: nothing here is a
 * decision in the approvals inbox, so "Waiting for a decision" never
 * moves. The IT manager sees none of it.
 */
export const AREAS: readonly Area[] = [
  { id: "ops.shifts", section: "time", group: "rosters",
    label: { en: "Shifts and branches", ar: "المناوبات والفروع" },
    status: "live", archetype: "custom",
    roles: ["hr", "gm", "manager"], route: at([]),
    keywords: "shifts roster rota branch coverage gaps open shifts swap " +
      "pattern rotation split night ramadan hours publish auto schedule" },
  { id: "ops.my-shifts", section: "time", group: "rosters",
    label: { en: "My shifts", ar: "مناوباتي" }, status: "live",
    archetype: "custom", roles: ["hr", "gm", "manager", "employee"],
    route: { section: "me", rest: ["shifts"] },
    keywords: "my shifts roster availability cannot work claim open shift " +
      "swap bid" },
  { id: "pay.branches", section: "pay", group: "month",
    label: { en: "Branch pay", ar: "رواتب الفروع" }, status: "live",
    archetype: "custom", roles: ["hr", "gm", "manager"], route: at(["pay"]),
    keywords: "branch pay run cost centre sign off consolidate salary " +
      "file split loan transfer staff" },
  { id: "reports.branches", section: "reports", group: "pay",
    label: { en: "Branch reports", ar: "تقارير الفروع" }, status: "live",
    archetype: "custom", roles: ["hr", "gm", "manager"],
    route: at(["reports"]),
    keywords: "branch reports labour cost budget overtime coverage cost " +
      "october september" },
];

export const SHIFTS_BLURBS: Readonly<Record<string, string>> = {
  "reports.branches": "What does each branch cost against its budget, " +
    "and what does its cover cost?",
};
