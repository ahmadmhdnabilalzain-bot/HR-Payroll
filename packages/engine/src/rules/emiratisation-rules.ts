import { EngineError } from "../errors";
import { deepFreeze } from "../freeze";
import { sourceOf } from "../sources";
import type { ParamValue, RuleParam, RulePack, RuleStatus } from "./types";

/**
 * Emiratisation, Nafis, GCC nationals and pension as one rule pack
 * (`ae-emiratisation`, version 2026-11-29). Every value is read from
 * docs/research/2026-11-29-emiratisation-nafis-gcc.md (section 8 gives
 * the value, its source and its date; section 0 gives which values rest
 * on one page only). Each rule carries what the engine's RuleParam
 * cannot: the tier of the source, the dates it holds, a single-source
 * mark and the flag that a lawyer must verify it. Nothing here says a
 * company complies. The older pack in emiratisation-pack.ts is kept for
 * the API report; this pack is open-ended on purpose, because nothing
 * is known after 2026: a date past an end date has no figure, and the
 * code says so instead of carrying the last one forward.
 */

/** official: the text or a second page says it. single-source: one
 * official page only. convention: our reading. unsourced: not found. */
export type EmiratiStatus = "official" | "single-source" | "convention" |
  "unsourced";

export interface EmiratiRule {
  key: string;
  value: ParamValue | null;
  status: EmiratiStatus;
  /** Tier of the source that states the value: 1 primary text, 2 an
   * official summary, 3 a reputable secondary; null: none. */
  tier: 1 | 2 | 3 | null;
  sourceIds: readonly string[];
  /** ISO day the value starts to hold; null: not stated. */
  effectiveFrom: string | null;
  /** ISO day of the last day it holds; null: no end stated. */
  effectiveTo: string | null;
  /** Always true until counsel clears the rule. */
  lawyerVerify: boolean;
  note: string;
}

const EC = "ENGINE_CONVENTION";

interface Opts {
  tier?: 1 | 2 | 3;
  from?: string;
  to?: string;
  note?: string;
}

function rule(key: string, value: ParamValue | null, status: EmiratiStatus,
  sourceIds: readonly string[], o: Opts = {}): EmiratiRule {
  return { key, value, status, tier: o.tier ?? null, sourceIds,
    effectiveFrom: o.from ?? null, effectiveTo: o.to ?? null,
    lawyerVerify: true, note: o.note ?? "" };
}

const official = (key: string, value: ParamValue, ids: string[],
  tier: 1 | 2, o: Opts = {}): EmiratiRule =>
  rule(key, value, "official", ids, { ...o, tier });
const single = (key: string, value: ParamValue, id: string,
  o: Opts = {}): EmiratiRule =>
  rule(key, value, "single-source", [id], { tier: 2, ...o });
const convention = (key: string, value: ParamValue, note: string,
  o: Opts = {}): EmiratiRule =>
  rule(key, value, "convention", [EC], { ...o, note });
const notFound = (key: string, note: string, ids: string[] = []):
  EmiratiRule => rule(key, null, "unsourced", ids, { note });

const B50 = "emirati.band50.";
const B20 = "emirati.band20.";
const CON = "emirati.contribution.";
const GCC = "emirati.gcc.";

/** Private sector, 50 or more staff. */
const LARGE: EmiratiRule[] = [
  official(B50 + "minHeadcount", 50, ["EM_U1", "EM_M1"], 2,
    { note: "From 2022 (year only stated). The sector list for this " +
      "band was not found; it appears to cover all sectors." }),
  official(B50 + "stepBps", 200, ["EM_U1", "EM_M1"], 2,
    { to: "2026-12-31", note: "2 points a year on skilled posts." }),
  single(B50 + "targetBps", 1000, "EM_U1",
    { to: "2026-12-31", note: "10% by the end of 2026. One page only: " +
      "the guidance page gives the 2% growth but not the 10%. Nothing " +
      "official was found for 2027." }),
  convention(B50 + "requiredRounding", "up",
    "Required posts are rounded up to a whole person. The rounding " +
    "MoHRE uses was not found."),
  convention(B50 + "denominator", "skilled-posts",
    "The target is on skilled posts. The definition of a skilled post " +
    "and the denominator were not found; HR types the flag."),
  notFound(B50 + "halfYearChecks", "A split into 1 point by 30 June " +
    "and 1 point by 31 December appears only in tier 3 snippets that " +
    "were not opened. Not applied.", ["EM_M1"]),
  notFound(B50 + "baselineRule", "Whether the 10% is absolute or a " +
    "baseline plus 2 points a year for a company that began above " +
    "zero: not stated."),
];

/** Private sector, 20 to 49 staff, listed activities, notified. */
const MID: EmiratiRule[] = [
  official(B20 + "minHeadcount", 20, ["EM_U1"], 2, { from: "2024-01-01",
    note: "Tier 1 text (R455) is the regime; the bounds are as u.ae " +
      "states them." }),
  official(B20 + "maxHeadcount", 49, ["EM_U1"], 2, { from: "2024-01-01" }),
  official(B20 + "notificationRequired", true, ["EM_R455"], 1,
    { from: "2024-01-01", note: "Targeted establishments are notified " +
      "through the Ministry's digital channels (Art 1(3)). Membership " +
      "is a notification, not something headcount alone decides." }),
  single(B20 + "activityCount", 14, "EM_U1", { from: "2024-01-01",
    note: "14 named activities, including financial and insurance " +
      "activities. The list is in the R455 annex and is not held here." }),
  official(B20 + "appointmentsRequired_2024", 1, ["EM_R455", "EM_U1"], 1,
    { from: "2024-01-01", to: "2024-12-31", note: "At least one " +
      "national employee appointed in 2024 (Art 1(2))." }),
  official(B20 + "appointmentsRequired_2025", 1, ["EM_R455", "EM_U1"], 1,
    { from: "2025-01-01", to: "2025-12-31", note: "Another national " +
      "appointed in 2025 (u.ae: one additional)." }),
  official(B20 + "maintainFrom", "2026-01-01", ["EM_U1"], 2,
    { from: "2026-01-01", note: "From the beginning of 2026 the total " +
      "number of nationals is maintained. Nothing was found for 2027." }),
  notFound(B20 + "incrementOrAbsolute", "Whether 'another' means one " +
    "more than the baseline or a second national in total: not found."),
];

/** Who counts, and the wage test. */
const COUNTING: EmiratiRule[] = [
  notFound("emirati.skilled.definition", "The MoHRE skill-level list " +
    "that defines a skilled post was not found."),
  single("emirati.countedNationalities", "AE", "EM_U2",
    { note: "GCC nationals are not counted towards the quota. One page " +
      "only (u.ae, updated 15 Oct 2026)." }),
  single("emirati.minWageFils", 600000, "EM_M2", { from: "2026-07-01",
    note: "From 1 Jul 2026 a national whose salary stays unadjusted " +
      "below AED 6,000 a month no longer counts. One page; a tier 3 " +
      "note repeats it." }),
  notFound("emirati.minWageBasis", "Whether the AED 6,000 is basic or " +
    "total pay: not found."),
  notFound("emirati.count.filters", "Whether a missing work permit, " +
    "wage-protection payment or pension registration removes a person " +
    "from the count: stated as employer duties (R663 Art 5), not as " +
    "count filters. MD 279/2022 was not read.", ["EM_NOT_READ"]),
];

/** Contributions as officially stated, and the circumvention ladder. */
const MONEY: EmiratiRule[] = [
  single(CON + "monthlyPerPostFils", 1000000, "EM_U1",
    { note: "AED 10,000 a month for each position required to be filled " +
      "by a national. No effective date and no formula were found." }),
  notFound(CON + "formula", "How a position required is counted and " +
    "from which month (MD 279/2022): not read.", ["EM_NOT_READ"]),
  convention(CON + "indicativeRule", "unfilled-posts-x-months",
    "Indicative exposure is unfilled posts times the stated monthly " +
    "rate. It is not a notice and not a bill."),
  official(CON + "band20.2025Fils", 9600000, ["EM_R455"], 1,
    { from: "2025-01-01", note: "AED 96,000 if no national was " +
      "appointed in 2024; may be paid in monthly instalments (Art 2)." }),
  official(CON + "band20.2026Fils", 10800000, ["EM_R455"], 1,
    { from: "2026-01-01", note: "AED 108,000 if no national was " +
      "appointed in 2025 (Art 2)." }),
  notFound(CON + "band20.maintenance", "The amount for 2026 maintenance " +
    "(a reduction after the target year, replace within two months or " +
    "pay): not found."),
  official("emirati.circumvention.fine_1", 10000000, ["EM_C43"], 1,
    { note: "AED 100,000 the first time. In force the day after the " +
      "Gazette; the Gazette date was not read." }),
  official("emirati.circumvention.fine_2", 30000000, ["EM_C43"], 1,
    { note: "AED 300,000 the second time." }),
  official("emirati.circumvention.fine_3", 50000000, ["EM_C43"], 1,
    { note: "AED 500,000 the third time." }),
  official("emirati.circumvention.baseline", "pre-circumvention-status",
    ["EM_C43"], 1, { note: "Art 6(8): the annual target is set on the " +
      "establishment's actual status before the circumvention." }),
];

/** CBUAE licensed firms: own regime, binding target not found. */
const CBUAE: EmiratiRule[] = [
  notFound("emirati.cbuae.regime", "Unconfirmed for this sector: " +
    "whether the MoHRE contribution also binds a licensed lender or " +
    "insurer, and which target binds one company, was not found. Target for " +
    "the sector to be confirmed with the client."),
  notFound("emirati.cbuae.bindingInstrument", "The instrument that " +
    "makes a sector target binding on one company (Cabinet Resolution " +
    "47/5 of 2022, named in the regulation's introduction): not read."),
  single("emirati.cbuae.sectorTarget.banking", 4500, "EM_CBUAE_PR",
    { to: "2026-12-31", note: "A sector figure from a press release, " +
      "not confirmed as a target for one company." }),
  single("emirati.cbuae.sectorTarget.insurance", 3000, "EM_CBUAE_PR",
    { to: "2026-12-31", note: "A sector figure, not a company target." }),
  single("emirati.cbuae.sectorTarget.exchangeAndFinance", 3000,
    "EM_CBUAE_PR", { to: "2027-12-31", note: "A sector figure." }),
  official("emirati.cbuae.fine.incorrectData_1", 2000000, ["EM_CB"], 1,
    { from: "2025-10-14", note: "Schedule 1: AED 20,000 per case." }),
  official("emirati.cbuae.fine.incorrectData_2", 5000000, ["EM_CB"], 1,
    { from: "2025-10-14", note: "Second time, AED 50,000." }),
  official("emirati.cbuae.fine.incorrectData_3", 10000000, ["EM_CB"], 1,
    { from: "2025-10-14", note: "Third time, AED 100,000." }),
  official("emirati.cbuae.fine.notifyPerNational", 2000000, ["EM_CB"], 1,
    { from: "2025-10-14", note: "Failure to notify, AED 20,000 per " +
      "national." }),
];

const HOME = (cc: string, er: number, ee: number, id: string, from: string,
  to: string | null, note: string): EmiratiRule[] => {
  const o: Opts = { from, ...(to === null ? {} : { to }), note };
  return [official(`${GCC}home.${cc}.employerBps`, er, [id], 2, o),
    official(`${GCC}home.${cc}.employeeBps`, ee, [id], 2, o)];
};

/** GCC nationals: counted apart, pension through the home scheme. */
const GULF: EmiratiRule[] = [
  official(GCC + "employerShareCapBps", 1500, ["EM_C64"], 1,
    { from: "2024-06-29", note: "Art 2: 15% of the subscription " +
      "calculation salary, or the share in effect in the home country, " +
      "whichever is less. The employee bears any difference." }),
  notFound(GCC + "capNetOfSupport", "Whether the cap is 15% or 12.5% " +
    "after government support: not found."),
  notFound(GCC + "governmentSupport", "Whether the 2.5 point government " +
    "support is paid for GCC nationals: not found."),
  ...HOME("BH", 1500, 700, "EM_G1", "2026-01-01", "2026-12-31",
    "Bahrain private sector, as printed on the page of 8 Apr 2025."),
  official(GCC + "home.BH.employerBps_2028", 1700, ["EM_G1"], 2,
    { from: "2028-01-01", note: "Printed as the end of a rise of 1 " +
      "point a year." }),
  convention(GCC + "home.BH.employerBps_2027", 1600,
    "Derived: one point a year between the printed 2026 and 2028 rows.",
    { from: "2027-01-01", to: "2027-12-31" }),
  ...HOME("OM", 1100, 750, "EM_G1", "2024-01-01", null,
    "Oman, on total salary."),
  ...HOME("SA", 900, 900, "EM_G1", "2025-04-08", null,
    "Saudi Arabia, on basic plus housing plus commission. The start " +
    "day is the page date, not a stated effective day."),
  ...HOME("KW", 1100, 750, "EM_G1", "2025-04-08", null,
    "Kuwait; the employee also pays 2.5% more, capped at KD 1,500. " +
    "The start day is the page date."),
  ...HOME("QA", 1400, 700, "EM_G1", "2023-01-03", null,
    "Qatar, on basic plus social plus housing up to QR 6,000."),
  official(GCC + "latePenaltyBpsPerDay", 10, ["EM_G3"], 2,
    { from: "2025-07-01", note: "0.1% a day from the 16th. The same " +
      "page's bullet says 1%; the body says 0.1%. Not resolved." }),
  official(GCC + "contributionDueDay", 15, ["EM_G2"], 2,
    { note: "Due no later than the 15th of the following month." }),
  notFound(GCC + "gratuityAfterRegistration", "End-of-service gratuity " +
    "for service after the extension system applied: not found. The " +
    "refusal of a GCC national's settlement stays."),
];

/** Pension for UAE nationals: which fund decides, not just the rate. */
const PENSION: EmiratiRule[] = [
  official("emirati.pension.cohortRule", "dl57-law7-emirate-fund",
    ["EM_G5", "EM_U3"], 2, { from: "2023-10-31", note: "Decree-Law 57 " +
      "covers nationals first employed from 31 Oct 2023 (private sector " +
      "in most emirates); Law 7 stays for people already insured; " +
      "nationals employed in the capital emirate are covered by its own " +
      "pension fund." }),
  official("emirati.pension.emirateFund.employeeBps", 1100, ["EM_U3"], 2,
    { from: "2023-01-01", note: "Newly insured, summary page only. The " +
      "start day is the year of the law." }),
  official("emirati.pension.emirateFund.employerBps", 1500, ["EM_U3"], 2,
    { from: "2023-01-01", note: "Newly insured, summary page only." }),
  notFound("emirati.pension.emirateFund.earlierInsured", "The rate for " +
    "people insured before the 2023 law: not found."),
  notFound("emirati.pension.dl57.salaryBase", "Whether the Decree-Law " +
    "57 base is basic or gross pay for the private sector: open."),
  official("emirati.pension.registerWithinMonths", 1, ["EM_R663"], 1,
    { note: "Art 5(4): register the national and pay the contributions " +
      "within one month of receiving the work permit." }),
];

/** Nafis: what the employer must do. No amounts were found. */
const NAFIS: EmiratiRule[] = [
  notFound("emirati.nafis.amounts", "No amount was read: the programme " +
    "pages were not reachable. Amounts are not set: take them from the " +
    "client's own Nafis statement.", ["EM_NAFIS_SNIPPET"]),
  official("emirati.nafis.noPayReduction", true, ["EM_R663", "EM_U1"], 1,
    { note: "R663 Art 4(2): support must not be used to cut the " +
      "employee's pay." }),
  official("emirati.nafis.reportContractChange", true,
    ["EM_R663", "EM_U1"], 1, { note: "R663 Art 5(6): report contract " +
      "amendments that may affect eligibility." }),
  single("emirati.nafis.programmeEndYear", 2040, "EM_U1",
    { note: "The programme has been extended until 2040." }),
];

export const EMIRATI_RULES: readonly EmiratiRule[] = deepFreeze([
  ...LARGE, ...MID, ...COUNTING, ...MONEY, ...CBUAE, ...GULF, ...PENSION,
  ...NAFIS]);

const STATUS: Record<EmiratiStatus, RuleStatus> = { official: "official",
  "single-source": "secondary", convention: "convention",
  unsourced: "unsourced" };

function toParam(r: EmiratiRule): RuleParam {
  const first = r.sourceIds[0];
  const source = r.status === "unsourced" || first === undefined ? null
    : sourceOf(first);
  return { value: r.value, status: STATUS[r.status], source };
}

const AE_EMIRATISATION_RULES: RulePack = {
  id: "ae-emiratisation",
  version: "2026-11-29",
  effectiveFrom: "2022-01-01",
  effectiveTo: null,
  params: Object.fromEntries(EMIRATI_RULES.map((r) =>
    [r.key, toParam(r)])),
};

/** The full pack. A date past a rule's own end date has no figure. */
export const EMIRATI_RULE_PACKS: readonly RulePack[] =
  deepFreeze([AE_EMIRATISATION_RULES]);

/** One rule with its marks; throws on a key that is not in the pack. */
export function emiratiRule(key: string): EmiratiRule {
  const r = EMIRATI_RULES.find((x) => x.key === key);
  if (r === undefined) {
    throw new EngineError("UNKNOWN_RULE",
      `unknown Emiratisation rule ${key}`, { key });
  }
  return r;
}

/** True when the rule holds on the day: its dates are not stated, or
 * the day is inside them. */
export function ruleHoldsOn(r: EmiratiRule, day: string): boolean {
  return (r.effectiveFrom === null || r.effectiveFrom <= day) &&
    (r.effectiveTo === null || day <= r.effectiveTo);
}

/** The words for a status, for a screen or a file. */
export const EMIRATI_STATUS_WORD: Record<EmiratiStatus, string> = {
  official: "Official", "single-source": "Single source",
  convention: "Our convention", unsourced: "Not found",
};
