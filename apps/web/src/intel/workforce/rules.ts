import {
  EMPLOYMENT_PACKS,
  PAYROLL_PACKS,
  requireParam,
  selectPack,
  TIME_PACKS,
  traceRule,
  type ParamValue,
  type ResolvedParam,
  type RulePack,
  type RuleParam,
  type TraceRule,
} from "@payroll/engine";
import type { SourceStatus } from "../../components/explain";

/**
 * The rules this module needs that the engine packs do not hold.
 * Resolved with the engine's own `selectPack` and `requireParam`, so a
 * figure carries the status the engine reports. Each value names its
 * source (docs/research/2026-11-29-uae-intelligence-rules.md and
 * docs/legal/2026-11-29-second-pass.md). Moving these into the engine
 * employment pack is a follow-up: no engine file is edited here.
 * Engineering input, not legal advice, not a compliance claim.
 */

const DL33 = "https://uaelegislation.gov.ae/en/legislations/1541/download";
const ER = "https://uaelegislation.gov.ae/en/legislations/1547/download";
const CBUAE = "https://www.centralbank.ae/";
const RULEBOOK = "https://rulebook.centralbank.ae/en/rulebook/";
const UAE = "https://u.ae/en/information-and-services/jobs/" +
  "Sector-of-employment/employment-in-the-private-sector/" +
  "emiratis-employment-in-private-sector";

const official = (value: ParamValue, url: string, note: string)
  : RuleParam => ({ value, status: "official", source: { url, note } });
/** A press release or a government summary page: not the legal text. */
const secondary = (value: ParamValue, url: string, note: string)
  : RuleParam => ({ value, status: "secondary", source: { url, note } });
const convention = (value: ParamValue, note: string): RuleParam =>
  ({ value, status: "convention",
    source: { url: "docs/specs/2026-11-29-intel-workforce.md", note } });

const INTEL_PACK: RulePack = {
  id: "ae-workforce-intel",
  version: "2026-11-29",
  effectiveFrom: "2022-02-02",
  effectiveTo: null,
  params: {
    // Art 47(2) as read (LB2): "must not exceed the wage ... three (3)
    // months, calculated according to the last wage received".
    compensationCapMonths: official(3, DL33,
      "Federal Decree-Law 33 of 2021, Article 47(2)"),
    // Which pay items make up "the wage": our reading.
    compensationWageBasis: convention("basic-plus-allowances",
      "Wage for the cap is basic pay plus recurring allowances"),
    // The engine lists notice pay as not computed; this is our reading.
    noticePayDivisor: convention(30,
      "Pay in lieu of notice is monthly wage / 30 x notice days"),
    // Art 54 (LB3): the Ministry decides up to and including AED 50,000.
    ministryLimitFils: official(5000000, DL33,
      "Federal Decree-Law 33 of 2021, Article 54 (individual disputes)"),
    // ER Art 29 (LB5): deductions from final pay lapse after 3 months.
    deductionLapseMonths: official(3, ER,
      "Executive Regulation (Cabinet Resolution 1 of 2022), Article 29"),
    // F&P C 4/2024 Art 10.4: notify the CBUAE of a resignation.
    fpResignationNoticeBusinessDays: official(5,
      RULEBOOK + "fitness-and-propriety-regulation",
      "CBUAE Fitness and Propriety Regulation C 4/2024, Article 10.4"),
    // Business days are weekdays: official holidays are not applied.
    businessDayRule: convention("weekdays-only",
      "Business days are Monday to Friday; holidays not applied"),
    // CBUAE release of 22 April 2026, as printed. A press release is an
    // announcement: the instrument that makes the target binding was not
    // found (register SP04 and LB10), so this is secondary.
    sectorTargetBps_bank: secondary(4500, CBUAE,
      "Press release (CBUAE, 22 April 2026), not the instrument: banking " +
      "45% by end of 2026; a sector target, not a quota for one company"),
    sectorTargetBps_insurer: secondary(3000, CBUAE,
      "Press release (CBUAE, 22 April 2026), not the instrument: " +
      "insurance companies 30% by end of 2026; a sector target, not a " +
      "quota for one company"),
    // u.ae: "AED 10,000 per month" for each unfilled post (MOHRE). The
    // engine's Emiratisation pack records AED 9,000 or 10,000 as
    // unresolved, so this page is a summary, not settled text.
    mohreMonthlyContributionFils: secondary(1000000, UAE,
      "Government summary page (u.ae), not the resolution text: AED " +
      "10,000 a month; the engine pack holds 9,000 or 10,000 as " +
      "unresolved; MOHRE sets the figure"),
    // Owner rule (LEDGER 24h, 24k): no group under five shown.
    payEquityMinGroup: convention(5,
      "Small-group suppression: no group under 5 is shown"),
    // A gap under this many percentage points of the band is not
    // highlighted; a screening convention, not a legal threshold.
    payEquityHighlightBps: convention(200,
      "Highlight an unexplained gap of 2.0 points of the band midpoint"),
    payEquityTenureBands: convention("3,6",
      "Tenure bands: under 3 years, 3 to 6, over 6"),
  },
};

export const INTEL_PACKS: readonly RulePack[] = [INTEL_PACK];

/** One param from this module's pack, as the engine resolves it. */
export function intelParam(key: string, onDate: string): ResolvedParam {
  return requireParam(selectPack(INTEL_PACKS, onDate), key);
}

export const intelInt = (key: string, onDate: string): number =>
  Number(intelParam(key, onDate).value);

/** A param from one of the engine's own packs. */
export function enginePayroll(key: string, onDate: string): ResolvedParam {
  return requireParam(selectPack(PAYROLL_PACKS, onDate), key);
}

export function engineEmployment(key: string, onDate: string)
  : ResolvedParam {
  return requireParam(selectPack(EMPLOYMENT_PACKS, onDate), key);
}

export function engineTime(key: string, onDate: string): ResolvedParam {
  return requireParam(selectPack(TIME_PACKS, onDate), key);
}

/** The explain panel's status words, from the engine's. */
export function statusOf(p: Pick<ResolvedParam, "status">): SourceStatus {
  switch (p.status) {
    case "official": return "official";
    case "secondary": return "secondary";
    case "convention": return "convention";
    default: return "unsourced";
  }
}

const ORDER: readonly SourceStatus[] = ["unsourced", "convention",
  "secondary", "official"];

/** The weakest of several statuses: a figure is as sure as its rules. */
export function weakest(rules: readonly Pick<ResolvedParam, "status">[])
  : SourceStatus {
  if (rules.length === 0) return "convention";
  return rules.map(statusOf).sort((a, b) =>
    ORDER.indexOf(a) - ORDER.indexOf(b))[0]!;
}

export const traceOf = (ps: readonly ResolvedParam[]): TraceRule[] =>
  ps.map(traceRule);

export const citationOf = (p: ResolvedParam): string =>
  p.source === null ? "No source" : p.source.note;

/** Words for a status, as the explain panel uses them. */
export const STATUS_WORD: Record<SourceStatus, string> = {
  official: "Official text", secondary: "Secondary source",
  convention: "Our convention", unsourced: "Not sourced" };

/**
 * Words that must never reach a screen or a file of this module: no
 * probability, likelihood, score of winning or court prediction (2.4 of
 * the research note: no official basis), and no compliance verdicts.
 */
export const FORBIDDEN = new RegExp([
  "probab", "likelihood", "likely to win", "win chance", "chance of",
  "risk score", "\\bodds\\b", "predict", "non-?compliant",
  "\\bcompliant\\b", "\\bunlawful\\b", "\\blawful\\b", "\\billegal\\b",
].join("|"), "i");
