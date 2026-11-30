import type { z } from "zod";
import * as payables from "./ledger-payables";
import * as gaps from "./ledger-payables-gaps";

/** Slice B's named schemas (OpenAPI components, EXAMPLES keys). */
const NAMES = ["SupplierView", "SupplierList", "BankChangeView",
  "VerificationView", "BillView", "BillList", "PaymentBatchView",
  "PaymentBatchList", "PayablesAgeingView", "ThresholdSettingsView",
  "ThresholdTestView", "FieldReviewList", "EinvoiceReadinessView"];

const SOURCES: Record<string, unknown> = { ...payables, ...gaps };

export const PAYABLES_SCHEMAS: Readonly<Record<string, z.ZodType>> =
  Object.fromEntries(NAMES.map((n) => {
    const s = SOURCES[n];
    if (s === undefined) throw new Error(`no schema ${n}`);
    return [n, s as z.ZodType];
  }));
