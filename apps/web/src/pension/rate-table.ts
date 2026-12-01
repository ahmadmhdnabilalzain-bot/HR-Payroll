import { GPSSA_PACKS, type RuleParam } from "@payroll/engine";

/**
 * The dated GPSSA settings table: one row per value the pension
 * calculation uses or relies on, each with its source, article, the
 * date it takes effect and the date we last read it on an official
 * page. A row we could not re-read today is "needs-confirmation"; its
 * value is still the value in the rule pack, unchanged. Nothing here
 * claims an authority accepts or checks a figure.
 */

export type RowStatus = "confirmed" | "needs-confirmation";
export type RowKind = "bps" | "fils" | "text";

export interface RateRow {
  id: string;
  kind: RowKind;
  /** The rule-pack key the value comes from, or null for a text row. */
  param: string | null;
  /** The official page the row was read from. */
  url: string;
  /** The article, section or heading on that page. */
  article: string;
  /** The date the rule takes effect, as the source states it. */
  effective: string;
  /** The date we last read the source on an official page. */
  lastRead: string;
  status: RowStatus;
  /** False for facts shown for reference that no calculation uses. */
  usedInCalc: boolean;
}

const DL57_URL = "https://uaelegislation.gov.ae/en/legislations/2254";
const L7_URL = "https://uaelegislation.gov.ae/en/legislations/1111";
const FAQ_URL = "https://gpssa.gov.ae/pages/en/help/faq";
const DL57_DATE = "31 Oct 2023";
const L7_DATE = "28 Apr 1999";
const STATUTE_READ = "26 Nov 2026";
const FAQ_READ = "1 Dec 2026";

export const RATE_ROWS: readonly RateRow[] = [
  { id: "dl57Employee", kind: "bps", param: "gpssaDl57EmployeeBps",
    url: DL57_URL, article: "Decree-Law 57/2023, Art 4(1)(a)",
    effective: DL57_DATE, lastRead: STATUTE_READ,
    status: "needs-confirmation", usedInCalc: true },
  { id: "dl57Employer", kind: "bps", param: "gpssaDl57EmployerBps",
    url: DL57_URL, article: "Decree-Law 57/2023, Art 4(1)(b)",
    effective: DL57_DATE, lastRead: STATUTE_READ,
    status: "needs-confirmation", usedInCalc: true },
  { id: "dl57Support", kind: "bps", param: "gpssaDl57GovSupportBps",
    url: DL57_URL, article: "Decree-Law 57/2023, Art 4(1)(b)",
    effective: DL57_DATE, lastRead: STATUTE_READ,
    status: "needs-confirmation", usedInCalc: true },
  { id: "dl57SupportBelow", kind: "fils",
    param: "gpssaDl57GovSupportBelowFils", url: DL57_URL,
    article: "Decree-Law 57/2023, Art 4(1)(b)", effective: DL57_DATE,
    lastRead: STATUTE_READ, status: "needs-confirmation",
    usedInCalc: true },
  { id: "dl57Min", kind: "fils", param: "gpssaDl57MinSalaryFils",
    url: DL57_URL, article: "Decree-Law 57/2023, Art 5(2)",
    effective: DL57_DATE, lastRead: STATUTE_READ,
    status: "needs-confirmation", usedInCalc: true },
  { id: "dl57Max", kind: "fils", param: "gpssaDl57MaxSalaryFils",
    url: DL57_URL, article: "Decree-Law 57/2023, Art 5(2)",
    effective: DL57_DATE, lastRead: STATUTE_READ,
    status: "needs-confirmation", usedInCalc: true },
  { id: "l7Employee", kind: "bps", param: "gpssaL7EmployeeBps",
    url: L7_URL, article: "Federal Law 7/1999, Art 2",
    effective: L7_DATE, lastRead: STATUTE_READ,
    status: "needs-confirmation", usedInCalc: true },
  { id: "l7Employer", kind: "bps", param: "gpssaL7EmployerBps",
    url: L7_URL, article: "Federal Law 7/1999, Art 2",
    effective: L7_DATE, lastRead: STATUTE_READ,
    status: "needs-confirmation", usedInCalc: true },
  { id: "l7Min", kind: "fils", param: "gpssaL7MinSalaryFils",
    url: L7_URL, article: "Federal Law 7/1999, Art 1(d)",
    effective: L7_DATE, lastRead: STATUTE_READ,
    status: "needs-confirmation", usedInCalc: true },
  { id: "l7Max", kind: "fils", param: "gpssaL7MaxSalaryFils",
    url: L7_URL, article: "Federal Law 7/1999, Art 1(d)",
    effective: L7_DATE, lastRead: STATUTE_READ,
    status: "needs-confirmation", usedInCalc: true },
  { id: "fixing", kind: "text", param: "gpssaFixingRule", url: FAQ_URL,
    article: "GPSSA FAQ: private sector, contribution salary",
    effective: "undated live page", lastRead: FAQ_READ,
    status: "confirmed", usedInCalc: true },
  { id: "window", kind: "text", param: null, url: FAQ_URL,
    article: "GPSSA FAQ: payment of contributions",
    effective: "undated live page", lastRead: FAQ_READ,
    status: "confirmed", usedInCalc: false },
  { id: "late", kind: "text", param: null, url: FAQ_URL,
    article: "GPSSA FAQ: late payment",
    effective: "undated live page", lastRead: FAQ_READ,
    status: "confirmed", usedInCalc: false },
  { id: "base", kind: "text", param: "gpssaContributionSalaryBase",
    url: FAQ_URL,
    article: "GPSSA FAQ: components of contribution salary",
    effective: "undated live page", lastRead: "30 Nov 2026",
    status: "needs-confirmation", usedInCalc: true },
];

/** The pack's value for a row, or null for a text row. */
export function rowParam(row: RateRow): RuleParam | null {
  if (row.param === null) return null;
  const v = GPSSA_PACKS[0]?.params[row.param];
  return v ?? null;
}

/**
 * A rate in basis points as a percentage, in integer arithmetic only:
 * 1100 is "11%", 1150 is "11.5%", 1105 is "11.05%". A value that is not
 * whole bps is not expected; it is shown as the pack gives it.
 */
export function percentOf(bps: string): string {
  if (!/^\d+$/.test(bps)) return bps;
  const b = BigInt(bps);
  const whole = b / 100n;
  const rest = b % 100n;
  if (rest === 0n) return `${whole}%`;
  const frac = rest.toString().padStart(2, "0").replace(/0+$/, "");
  return `${whole}.${frac}%`;
}

/** Rows that still need confirmation, for the settings screen. */
export function openRows(rows: readonly RateRow[] = RATE_ROWS): number {
  return rows.filter((r) => r.status === "needs-confirmation").length;
}
