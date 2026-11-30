// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { PeriodStatus } from "@payroll/engine";
import type { Journal } from "../ledger/derive";
import { LISTED_PERIODS } from "../ledger/periods";
import type { Share, ShareKind } from "./model";

/**
 * What the finance officer may share. A period must be closed; a
 * journal must be one the system posted from a pay run, a salary file
 * or a statement match (a settlement or a manual journal can name a
 * person, so those are never offered); a report is one of a short
 * list of company-level reports. Pure: the screen passes the ledger.
 */
export interface ReportChoice {
  /** The report's area id. */
  ref: string;
  label: { en: string; ar: string };
  line: { en: string; ar: string };
}

export const REPORT_CHOICES: readonly ReportChoice[] = [
  { ref: "reports.summary", label: { en: "Pay summary",
    ar: "ملخص الرواتب" }, line: { en: "The month's pay and how it " +
    "compares with last month.", ar: "رواتب الشهر ومقارنتها بالشهر " +
    "السابق." } },
  { ref: "reports.variance", label: { en: "Pay variance",
    ar: "فروق الرواتب" }, line: { en: "Why gross pay changed, by " +
    "cause.", ar: "سبب تغيّر إجمالي الرواتب حسب السبب." } },
  { ref: "reports.departments", label: { en: "Cost by department",
    ar: "التكلفة حسب القسم" }, line: { en: "What each department " +
    "costs.", ar: "تكلفة كل قسم." } },
  { ref: "reports.cost-budget", label: { en: "Cost against budget",
    ar: "التكلفة مقابل الميزانية" }, line: { en: "Cost against the " +
    "budget, by month.", ar: "التكلفة مقابل الميزانية حسب الشهر." } },
];

/** The journal sources that carry no person's name. */
const PLAIN: readonly string[] = ["pay-run", "salary-file", "stmt-match"];

export const plainJournals = (all: readonly Journal[]): Journal[] =>
  all.filter((j) => j.origin === "system" && PLAIN.includes(j.source));

/** Closed months, oldest first. */
export const closedPeriods = (status: (p: string) => PeriodStatus)
  : string[] => LISTED_PERIODS.filter((p) => status(p) === "closed");

export const reportOf = (ref: string): ReportChoice | undefined =>
  REPORT_CHOICES.find((r) => r.ref === ref);

/** True when what a share points at can still be found. */
export function stillThere(s: Pick<Share, "kind" | "ref">,
  journals: readonly Journal[]): boolean {
  if (s.kind === "report") return reportOf(s.ref) !== undefined;
  if (s.kind === "period") return LISTED_PERIODS.includes(s.ref);
  return plainJournals(journals).some((j) => j.id === s.ref);
}

export const KINDS: readonly ShareKind[] = ["period", "journal",
  "report"];
