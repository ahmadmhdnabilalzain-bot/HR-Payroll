import {
  EINVOICING_PACKS,
  einvoicingDeadlines,
  fils,
  selectPack,
  type EinvoicingDeadlines,
  type Fils,
  type ParamValue,
  type RuleStatus,
} from "@payroll/engine";

/**
 * The readiness dates, read from the engine's e-invoicing rule pack.
 * Nothing is worked out here: a date is shown as the pack holds it,
 * with the status and the source the pack gives it. A rule the pack
 * marks unsourced has no value, and the page says it is not computed.
 * No date is compared with today: the page does not say that a date is
 * due, late or missed.
 */
export type DateKey = "largeAppointBy" | "largeGoLive" | "smallAppointBy" |
  "smallGoLive" | "voluntaryFrom" | "largeRevenueThresholdFils" |
  "issueWindowBusinessDays" | "ftaReportingDeadline";

export const DATE_KEYS: readonly DateKey[] = ["largeAppointBy",
  "largeGoLive", "smallAppointBy", "smallGoLive", "voluntaryFrom",
  "largeRevenueThresholdFils", "issueWindowBusinessDays",
  "ftaReportingDeadline"];

export type DateStatus = "official" | "secondary" | "convention" |
  "unsourced";

export interface DateRow {
  key: DateKey;
  /** A date (ISO), a whole number, or null when the pack has no value. */
  value: ParamValue | null;
  status: DateStatus;
  /** The source's own note and address; null when unsourced. */
  note: string | null;
  url: string | null;
  packVersion: string;
  /** "large" or "small" when the row belongs to a revenue band. */
  band: "large" | "small" | null;
}

const statusOf = (s: RuleStatus): DateStatus =>
  s === "official" || s === "secondary" || s === "convention" ? s
    : "unsourced";

const bandOf = (k: DateKey): DateRow["band"] =>
  k.startsWith("large") && k !== "largeRevenueThresholdFils" ? "large"
    : k.startsWith("small") ? "small" : null;

/** The rows, in the order of DATE_KEYS, from the pack in force. */
export function dateRows(asOf: string): DateRow[] {
  const pack = selectPack(EINVOICING_PACKS, asOf);
  return DATE_KEYS.map((key): DateRow => {
    const p = pack.params[key];
    return { key, value: p?.value ?? null,
      status: p === undefined ? "unsourced" : statusOf(p.status),
      note: p?.source?.note ?? null, url: p?.source?.url ?? null,
      packVersion: pack.version, band: bandOf(key) };
  });
}

/** The company's band and dates from the revenue a person entered. */
export function bandFor(revenue: Fils | null, asOf: string)
  : EinvoicingDeadlines {
  return einvoicingDeadlines(revenue, asOf).value;
}

/** An amount of AED as whole fils (a bigint-safe brand). */
export const revenueFils = (aed: number): Fils => fils(BigInt(aed));
