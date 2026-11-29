import type { z } from "zod";
import * as monthEnd from "./ledger-month-end";

/** Slice E's named schemas (OpenAPI components, EXAMPLES keys). */
const NAMES = ["AccrualMethodView", "MonthEndPlanView", "MonthEndPrepared",
  "MonthEndRunView", "MonthEndRunList", "MonthEndBooked",
  "ProvisionTieOutView", "ProvisionRollForwardView", "ExpenseScheduleView",
  "ExpenseScheduleList"];

export const MONTH_END_SCHEMAS: Readonly<Record<string, z.ZodType>> =
  Object.fromEntries(NAMES.map((n) => {
    const s = (monthEnd as Record<string, unknown>)[n];
    if (s === undefined) throw new Error(`no schema ${n}`);
    return [n, s as z.ZodType];
  }));
