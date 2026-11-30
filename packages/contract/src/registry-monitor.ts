import type { z } from "zod";
import * as monitor from "./monitor";

/** Error monitoring and uptime (OpenAPI components, EXAMPLES keys). */
const NAMES = ["ErrorReportCreate", "ErrorReportAccepted", "ErrorGroup",
  "ErrorGroupList", "ErrorGroupDetail", "AlertRule", "AlertRulesPut",
  "AlertRuleSet", "UptimeStatus", "HealthProbe"];

export const MONITOR_SCHEMAS: Readonly<Record<string, z.ZodType>> =
  Object.fromEntries(NAMES.map((n) => {
    const s = (monitor as Record<string, unknown>)[n];
    if (s === undefined) throw new Error(`no schema ${n}`);
    return [n, s as z.ZodType];
  }));
