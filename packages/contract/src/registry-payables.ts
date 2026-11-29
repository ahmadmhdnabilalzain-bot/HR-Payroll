import type { z } from "zod";
import * as payables from "./ledger-payables";

/** Slice B's named schemas (OpenAPI components, EXAMPLES keys). */
const NAMES = ["SupplierView", "SupplierList", "BankChangeView",
  "VerificationView", "BillView", "BillList", "PaymentBatchView",
  "PaymentBatchList"];

export const PAYABLES_SCHEMAS: Readonly<Record<string, z.ZodType>> =
  Object.fromEntries(NAMES.map((n) => {
    const s = (payables as Record<string, unknown>)[n];
    if (s === undefined) throw new Error(`no schema ${n}`);
    return [n, s as z.ZodType];
  }));
