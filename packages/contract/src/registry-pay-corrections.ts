import type { z } from "zod";
import * as pc from "./payroll-pay-corrections";

/** Pay correction schemas (OpenAPI components, EXAMPLES keys). */
const NAMES = ["PayCorrectionCreate", "PayCorrection",
  "PayCorrectionList"];

export const PAY_CORRECTION_SCHEMAS: Readonly<Record<string, z.ZodType>> =
  Object.fromEntries(NAMES.map((n) => {
    const s = (pc as Record<string, unknown>)[n];
    if (s === undefined) throw new Error(`no schema ${n}`);
    return [n, s as z.ZodType];
  }));
