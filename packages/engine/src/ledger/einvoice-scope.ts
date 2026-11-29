import type { Fils } from "../money";
import type { RulePack } from "../rules/types";
import { einvoicingDeadlines, type RevenueBand } from "../tax/einvoicing";

/**
 * The e-invoicing scope flag (spec 3.16, slice F): the revenue band and
 * the two dates the rule pack returns, labelled as a flag. It does not
 * say whether a date is due, past or overdue, and it names no fine: that
 * is not settled in the spec (register row to be added), so the caller
 * shows the dates and this label and nothing is compared with a clock.
 */
export const SCOPE_LABEL = "Flag only, not computed here";

export interface ScopeFlag {
  status: "flag-only";
  label: typeof SCOPE_LABEL;
  band: RevenueBand;
  /** The dates exactly as the pack returns them, or null. */
  appointBy: string | null;
  goLive: string | null;
  /** The pack version in force, for the reader to cite. */
  asOf: string;
}

/**
 * `revenue` is what a person entered (null when not entered); `asOf`
 * only selects the pack version and is not compared with the dates.
 */
export function scopeFlag(revenue: Fils | null, asOf: string,
  packs?: readonly RulePack[]): ScopeFlag {
  const d = einvoicingDeadlines(revenue, asOf, packs).value;
  return { status: "flag-only", label: SCOPE_LABEL, band: d.band,
    appointBy: d.appointBy, goLive: d.goLive, asOf };
}
