import type { z } from "zod";
import * as expense from "./ledger-expense";

/** The expense-in-ledger schemas (OpenAPI components, EXAMPLES keys). */
const NAMES = ["ExpenseGroupRead", "ExpenseGroupList", "ClaimLedgerList"];

export const LEDGER_EXPENSE_SCHEMAS: Readonly<Record<string, z.ZodType>> =
  Object.fromEntries(NAMES.map((n) => {
    const s = (expense as Record<string, unknown>)[n];
    if (s === undefined) throw new Error(`no schema ${n}`);
    return [n, s as z.ZodType];
  }));
