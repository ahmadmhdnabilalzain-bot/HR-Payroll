import type { z } from "zod";
import * as tenant from "./tenant-config";

/** The tenant configuration schemas (OpenAPI components, EXAMPLES keys). */
const NAMES = ["TenantConfigView", "TenantConfigFull", "TenantVersionList",
  "TenantVersionView"];

export const TENANT_SCHEMAS: Readonly<Record<string, z.ZodType>> =
  Object.fromEntries(NAMES.map((n) => {
    const s = (tenant as Record<string, unknown>)[n];
    if (s === undefined) throw new Error(`no schema ${n}`);
    return [n, s as z.ZodType];
  }));
