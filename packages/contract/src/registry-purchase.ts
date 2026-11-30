import type { z } from "zod";
import * as purchase from "./purchase";

/** Purchase's named schemas (OpenAPI components, EXAMPLES keys). */
const NAMES = ["PurchaseMatchResult", "PurchaseQuoteComparison",
  "PurchaseRouteResult"];

export const PURCHASE_SCHEMAS: Readonly<Record<string, z.ZodType>> =
  Object.fromEntries(NAMES.map((n) => {
    const s = (purchase as Record<string, unknown>)[n];
    if (s === undefined) throw new Error(`no schema ${n}`);
    return [n, s as z.ZodType];
  }));
