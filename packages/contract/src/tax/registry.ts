import type { z } from "zod";
import * as categories from "./categories";
import * as parameters from "./parameters";
import * as profile from "./profile";

/** Plan 12's named schemas (OpenAPI components and EXAMPLES keys). */
const NAMES: [Record<string, unknown>, string[]][] = [
  [profile, ["TaxProfileBody", "TaxProfile", "TaxProfileUpdate"]],
  [categories, ["TaxCategory", "TaxCategoryList", "TaxCategoryCreate",
    "TaxCategoryUpdate"]],
  [parameters, ["ParamView", "TaxParameters"]],
];

export const TAX_SCHEMAS: Readonly<Record<string, z.ZodType>> =
  Object.fromEntries(NAMES.flatMap(([mod, names]) => names.map((n) => {
    const s = mod[n];
    if (s === undefined) throw new Error(`no schema ${n}`);
    return [n, s as z.ZodType];
  })));
