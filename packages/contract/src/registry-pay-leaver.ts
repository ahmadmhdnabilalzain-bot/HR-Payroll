import type { z } from "zod";
import * as leaver from "./pay-leaver";

const NAMES = ["PayLeaverSettingsInput", "PayLeaverSettings",
  "PayLoanBalance", "PayLoanBalanceList", "PayLoanBalanceQuery",
  "PayRunLeaverSettlements"];

/** Leaver and deduction depth schemas (OpenAPI components). */
export const PAY_LEAVER_SCHEMAS: Readonly<Record<string, z.ZodType>> =
  Object.fromEntries(NAMES.map((n) => {
    const s = (leaver as Record<string, unknown>)[n];
    if (s === undefined) throw new Error(`no schema ${n}`);
    return [n, s as z.ZodType];
  }));
