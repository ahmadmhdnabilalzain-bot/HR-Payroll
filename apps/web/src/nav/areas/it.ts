// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { forItCount } from "../../it/model";
import type { Area } from "../types";

const ROLES = ["it", "hr", "gm"] as const;
const at = (rest: string[]) => ({ section: "it" as const, rest });

/**
 * IT requests (Operations and Reports): the IT manager's queue, the
 * equipment stock, the equipment records and the report. "For IT" is
 * its own count, never part of "Waiting for a decision". No pay.
 */
export const AREAS: readonly Area[] = [
  { id: "it.requests", section: "time", group: "today",
    label: { en: "IT requests", ar: "طلبات تقنية المعلومات" },
    status: "live", archetype: "LF", roles: ROLES, route: at(["requests"]),
    count: (c) => c.state.role === "it" ? forItCount(c.data, c.state)
      : null,
    keywords: "it requests equipment monitor laptop keyboard mouse " +
      "headset phone docking licence software access folder printer " +
      "meeting room fulfil queue technician for it" },
  { id: "it.stock", section: "time", group: "today",
    label: { en: "IT stock", ar: "مخزون تقنية المعلومات" },
    status: "live", archetype: "LF", roles: ROLES, route: at(["stock"]),
    keywords: "it stock equipment in stock reserved reorder level " +
      "low stock" },
  { id: "it.assets", section: "time", group: "today",
    label: { en: "Equipment records", ar: "سجلات المعدات" },
    status: "live", archetype: "LF", roles: ROLES, route: at(["assets"]),
    keywords: "asset tag serial equipment records returned replace " +
      "old laptop" },
  { id: "it.report", section: "reports", group: "analysis",
    label: { en: "IT requests report", ar: "تقرير طلبات تقنية المعلومات" },
    status: "live", archetype: "RP", roles: ROLES, route: at(["report"]),
    keywords: "it requests report turnaround stock manual steps pdf" },
];
