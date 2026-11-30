import type { z } from "zod";
import * as bi from "./bi-feed";

/** REP-020 named schemas (OpenAPI components, EXAMPLES keys). */
const NAMES = ["BiDataset", "BiDatasetList", "BiFeed",
  "BiAllowList", "BiAllowSet"];

export const BI_SCHEMAS: Readonly<Record<string, z.ZodType>> =
  Object.fromEntries(NAMES.map((n) => {
    const s = (bi as Record<string, unknown>)[n];
    if (s === undefined) throw new Error(`no schema ${n}`);
    return [n, s as z.ZodType];
  }));
