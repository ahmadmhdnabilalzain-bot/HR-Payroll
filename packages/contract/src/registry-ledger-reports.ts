import type { z } from "zod";
import * as reports from "./ledger-reports";

/** Slice D's named schemas (OpenAPI components, EXAMPLES keys). */
const NAMES = ["TrialBalance", "GeneralLedger", "DimensionReport",
  "ProfitAndLoss", "BalanceSheet", "CashView", "CloseChecklist",
  "ReportDocument"];

export const LEDGER_REPORT_SCHEMAS: Readonly<Record<string, z.ZodType>> =
  Object.fromEntries(NAMES.map((n) => {
    const s = (reports as Record<string, unknown>)[n];
    if (s === undefined) throw new Error(`no schema ${n}`);
    return [n, s as z.ZodType];
  }));
