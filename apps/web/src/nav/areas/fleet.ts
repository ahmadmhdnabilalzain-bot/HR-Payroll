// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { world } from "../../fleet/model";
import { dueReminders } from "../../fleet/reminders";
import { visibleFines } from "../../fleet/see";
import {
  forFleetCount,
  needsHr,
  openForDriver,
  waitingSignoff,
} from "../../fleet/work";
import type { Area, NavCtx } from "../types";

const OFFICE = ["hr", "gm", "manager"] as const;
const at = (rest: string[]) => ({ section: "fleet" as const, rest });

const finesCount = (c: NavCtx): number | null => {
  const w = world(c.data, c.state);
  const s = c.state;
  if (s.role === "hr") return w.fines.filter(needsHr).length;
  if (s.role === "gm") return waitingSignoff(w).length;
  return visibleFines(c.data, s, w).filter(openForDriver).length;
};

/**
 * Fleet: company cars and traffic fines. HR (the fleet officer) works
 * it, the General manager signs off what the company pays, a manager
 * sees the team's, an employee only their own car and fines; the IT
 * manager none. "Fleet" counts are their own and none of these ids is a
 * decision (nav/short.ts), so Waiting for a decision never moves.
 */
export const AREAS: readonly Area[] = [
  { id: "fleet.vehicles", section: "time", group: "today",
    label: { en: "Company cars", ar: "سيارات الشركة" }, status: "live",
    archetype: "LF", roles: OFFICE, route: at(["vehicles"]),
    keywords: "fleet company cars vehicles plate registration mulkiya " +
      "insurance service odometer fuel card assign handover return" },
  { id: "fleet.fines", section: "time", group: "today",
    label: { en: "Traffic fines", ar: "المخالفات المرورية" },
    status: "live", archetype: "LF", roles: OFFICE, route: at(["fines"]),
    count: finesCount, keywords: "traffic fines car police black points " +
      "salik darb parking toll driver recover pay by company dispute" },
  { id: "fleet.reminders", section: "time", group: "today",
    label: { en: "Fleet reminders", ar: "تذكيرات الأسطول" },
    status: "live", archetype: "LF", roles: ["hr", "gm"],
    route: at(["reminders"]), count: (c) => c.state.role === "hr"
      ? dueReminders(c.data, world(c.data, c.state)).length : null,
    keywords: "fleet reminders registration insurance service licence " +
      "early payment window due" },
  { id: "fleet.mine", section: "me", group: "mine",
    label: { en: "Car and fines", ar: "سيارتي ومخالفاتي" },
    status: "live", archetype: "custom", roles: ["manager", "employee"],
    route: at(["mine"]), count: (c) => forFleetCount(c.data, c.state),
    keywords: "my car company car fines handover return keys fuel " +
      "traffic fine tolls" },
  { id: "fleet.report", section: "reports", group: "analysis",
    label: { en: "Fleet report", ar: "تقرير الأسطول" }, status: "live",
    archetype: "RP", roles: ["hr", "gm"], route: at(["report"]),
    keywords: "fleet report cars fines cost per car per driver pdf csv " +
      "excel" },
];
