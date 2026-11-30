import { ALLOW, type AuditInput, type Flat } from "@payroll/glossary";
import { ar } from "../src/i18n/ar";
import { en } from "../src/i18n/en";
import { flatten } from "../src/i18n/t";

/**
 * Keys that exist only for the WPS route (the tenant-wps test lists
 * the same ones). A tenant off that route never sees them, so the WPS
 * wording scan skips them.
 */
export const WPS_ONLY_KEYS: ReadonlySet<string> = new Set([
  "payrun.paySubWps", "payrun.readyWps", "payrun.routeNote",
  "errors.COMPANY_WPS_SETTINGS_MISSING",
  // The labour-rules WPS reference page names the system it tests.
  "labourrules.wpsTitle", "labourrules.wpsOutside",
  "labourrules.ncHireWpsSetupDays", "labourrules.whyHireWpsSetupDays",
]);

/** The live catalogues, flattened, with the allowances. */
export function auditInput(): AuditInput {
  return {
    en: flatten(en) as Flat,
    ar: flatten(ar) as Flat,
    wpsOnlyKeys: WPS_ONLY_KEYS,
    allow: ALLOW,
  };
}
