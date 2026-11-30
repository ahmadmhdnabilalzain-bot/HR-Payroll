import { parseIsoDate } from "../dates";
import { EngineError } from "../errors";
import { fils, type Fils } from "../money";
import { TraceBuilder } from "../trace";
import type { Traced } from "../trace-types";
import {
  boolOf,
  labourPack,
  notComputedKey,
  numOf,
  textOf,
  type NotComputed,
} from "./common";

/** A checkpoint of the 50-or-more band: a date or not computed. */
export type CheckDate = { computed: true; date: string } | NotComputed;

export interface EmiratisationConfirmed {
  /** 2% a year for 50 or more staff (MOHRE targets page). */
  annualGrowthPercent: number;
  /** 1% in the first half and 1% in the second half. */
  growthPercentPerHalfYear: number;
  firstHalfDeadline2026: string;
  secondHalfCheck: CheckDate;
  /** 10 per cent by the end of 2026, in basis points. */
  targetBpsEnd2026: number;
  /** 20 to 49 staff: maintain the total, so the count stays at 2. */
  midRequired2026: number;
  midContribution2026: NotComputed;
  gccNotCounted: boolean;
  wording: string;
}

const WORDING = "As we read it, MOHRE: 1% growth by 30 June and 1% by " +
  "year end for 50 or more staff; AED 10,000 per month per unfilled " +
  "post from 1 July 2026. No 31 December check date and no 20 to 49 " +
  "amount for 2026 is stated.";

/** The confirmed Emiratisation facts of research section 7. */
export function emiratisationConfirmed(onDate: string):
  Traced<EmiratisationConfirmed> {
  const pack = labourPack(onDate);
  const annual = numOf(pack, "emiLargeAnnualGrowthPercent");
  const half = numOf(pack, "emiLargeGrowthPercentPerHalfYear");
  const first = textOf(pack, "emiLargeFirstHalfCheckDate2026");
  const bps = numOf(pack, "emiLargeTargetBpsEnd2026");
  const mid = numOf(pack, "emiMidRequired2026");
  const gcc = boolOf(pack, "emiGccNotCounted");
  const t = new TraceBuilder();
  t.add({ id: "labour.emirati.confirmed", label: "Confirmed facts",
    formula: "values read from official pages, as listed",
    inputs: { onDate }, result: "see rules",
    rules: [annual.rule, half.rule, first.rule, bps.rule, mid.rule,
      gcc.rule] });
  return { value: { annualGrowthPercent: annual.v,
    growthPercentPerHalfYear: half.v, firstHalfDeadline2026: first.v,
    secondHalfCheck: notComputedKey("emiLargeSecondHalfCheckDate"),
    targetBpsEnd2026: bps.v, midRequired2026: mid.v,
    midContribution2026: notComputedKey("emiMidContribution2026"),
    gccNotCounted: gcc.v, wording: WORDING }, trace: t.lines() };
}

export interface EmiratisationContribution {
  /** Per month and in total, for the posts and months given. */
  perPostPerMonth: Fils;
  months: number;
  unfilledPosts: number;
  total: Fils;
}

function whole(value: number, field: string, min: number): void {
  if (!Number.isSafeInteger(value) || value < min) {
    throw new EngineError("INVALID_COUNT",
      `${field} must be a whole number of at least ${min}`,
      { field, value: String(value) });
  }
}

/**
 * AED 10,000 a month per unfilled post for 50 or more staff, from 1 July
 * 2026 (MOHRE news, 22 Jun 2026). `firstMonth` is the first month
 * counted, as a date. Before 1 July 2026 the contribution is not
 * computed. How a first-half shortfall is charged is not stated.
 */
export function emiratisationContribution(
  unfilledPosts: number,
  firstMonth: string,
  months: number,
): Traced<EmiratisationContribution | NotComputed> {
  whole(unfilledPosts, "unfilledPosts", 0);
  whole(months, "months", 1);
  parseIsoDate(firstMonth, "firstMonth");
  const pack = labourPack(firstMonth);
  const from = textOf(pack, "emiContributionFrom");
  const per = numOf(pack, "emiContributionPerPostPerMonthFils");
  const t = new TraceBuilder();
  if (firstMonth < from.v) {
    const n = notComputedKey("emiHalfYearShortfallCharge");
    t.add({ id: "labour.emirati.contribution", label: "Contribution",
      formula: "from the start date only", inputs: { firstMonth },
      result: "not computed", rules: [from.rule] });
    return { value: n, trace: t.lines() };
  }
  const perPost = fils(BigInt(per.v));
  const total = fils(perPost * BigInt(unfilledPosts) * BigInt(months));
  t.add({ id: "labour.emirati.contribution", label: "Contribution",
    formula: "unfilled posts x amount per post per month x months",
    inputs: { unfilledPosts: String(unfilledPosts),
      months: String(months), firstMonth }, result: String(total),
    rules: [from.rule, per.rule] });
  return { value: { perPostPerMonth: perPost, months, unfilledPosts,
    total }, trace: t.lines() };
}
