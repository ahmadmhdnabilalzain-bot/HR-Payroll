import type { z } from "zod";
import * as pro from "./pro";

/** PRO share portal (OpenAPI components, EXAMPLES keys). */
const NAMES = ["ProCaseCreate", "ProLinkCreate", "ProPaymentRecord",
  "ProQuotationSubmit", "ProInvoiceSubmit", "ProCaseView", "ProLinkView",
  "ProCaseList", "ProCaseDetail", "ProCaseCreated", "ProLinkIssued",
  "ProPortalCase", "ProPortalReceipt"];

export const PRO_SCHEMAS: Readonly<Record<string, z.ZodType>> =
  Object.fromEntries(NAMES.map((n) => {
    const s = (pro as Record<string, unknown>)[n];
    if (s === undefined) throw new Error(`no schema ${n}`);
    return [n, s as z.ZodType];
  }));
