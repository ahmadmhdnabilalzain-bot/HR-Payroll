import {
  calculateGratuity,
  type GratuityInput,
  type GratuityOutcome,
} from "../gratuity";
import { intParam, roundingParam } from "../gratuity-params";
import { fils, mulDiv, type Fils } from "../money";
import { GRATUITY_PACKS } from "../rules/gratuity-pack";
import { selectPack } from "../rules/select";
import { TIME_PACKS } from "../rules/time-pack";
import type { ParamValue, RulePack } from "../rules/types";
import { TraceBuilder } from "../trace";
import type { Traced } from "../trace-types";
import { boolOf, labourPack, numOf } from "./common";
import { equivalentDays, hoursRatio, type PartTimeHours } from
  "./part-time-hours";

export interface PartTimeLeave {
  percentage: string;
  /** Full-time annual leave days the ratio is applied to. */
  fullTimeDays: number;
  /** Working days a week at the daily maximum (information). */
  equivalentDaysPerWeek: string;
  /** Whole days; a part of a day counts as a full day. */
  days: number;
  minimumApplied: boolean;
  wording: string;
}

const LEAVE_WORDING = "As we read it, ER Art 18: contract hours over " +
  "full-time hours times the annual leave, a part of a day counted as " +
  "a full day, never under five working days a year. Sick and other " +
  "leave for part-time workers is not addressed.";

/** Part-time annual leave (DL Art 29(2), ER Art 18), by contract hours. */
export function partTimeAnnualLeave(
  hours: PartTimeHours,
  onDate: string,
): Traced<PartTimeLeave> {
  const pack = labourPack(onDate);
  const ratio = hoursRatio(hours);
  const full = intParam(selectPack(TIME_PACKS, onDate),
    "timeAnnualLeaveMinDays", undefined, 1);
  const min = numOf(pack, "partTimeLeaveMinWorkingDays");
  const perDay = numOf(pack, "partTimeLeaveMaxHoursPerDay");
  const exact = full.v * ratio.num;
  const whole = Number((exact + ratio.den - 1n) / ratio.den);
  const days = Math.max(whole, min.v);
  const t = new TraceBuilder();
  t.add({ id: "labour.parttime.leave", label: "Part-time annual leave",
    formula: "ceil(full-time days x contract hours / full-time hours), " +
      "at least the minimum", inputs: { percentage: ratio.percentage,
      fullTimeDays: String(full.v), minimum: String(min.v) },
    result: String(days), rules: [full.rule, min.rule, perDay.rule] });
  return { value: { percentage: ratio.percentage,
    fullTimeDays: Number(full.v), minimumApplied: whole < min.v, days,
    equivalentDaysPerWeek: equivalentDays(hours, perDay.v),
    wording: LEAVE_WORDING }, trace: t.lines() };
}

export interface PartTimeGratuityInput {
  service: GratuityInput;
  hours: PartTimeHours;
  /** A temporary employment model has no end-of-service pay. */
  temporaryEmployment: boolean;
}

export interface PartTimeGratuity {
  amount: Fils;
  outcome: GratuityOutcome;
  reason: string;
  fullTimeAmount: Fils;
  percentage: string;
  wording: string;
}

const GRATUITY_WORDING = "As we read it, ER Art 30(1): the full-time " +
  "gratuity times annual contract hours over annual full-time hours. " +
  "None under a year of service or for temporary employment (Art " +
  "30(2)). The ratio is taken as constant over the service.";

function zero(reason: string, outcome: GratuityOutcome, pct: string,
  full: Fils): PartTimeGratuity {
  return { amount: fils(0n), outcome, reason, fullTimeAmount: full,
    percentage: pct, wording: GRATUITY_WORDING };
}

/**
 * Part-time gratuity (ER Art 30): the full-time gratuity of the same
 * service, times the hours ratio, rounded once by the pack's mode.
 */
export function partTimeGratuity(
  input: PartTimeGratuityInput,
  packs: readonly RulePack[] = GRATUITY_PACKS,
  ov?: Record<string, ParamValue>,
): Traced<PartTimeGratuity> {
  const ratio = hoursRatio(input.hours);
  const lp = labourPack(input.service.lastWorkingDate);
  const excluded = boolOf(lp, "partTimeGratuityTemporaryExcluded");
  const t = new TraceBuilder();
  if (input.temporaryEmployment && excluded.v) {
    t.add({ id: "labour.parttime.gratuity", label: "Part-time gratuity",
      formula: "none under a temporary employment model",
      inputs: { temporaryEmployment: "true" }, result: "0",
      rules: [excluded.rule] });
    return { value: zero("no end-of-service pay under a temporary " +
      "employment model (ER Art 30(2))", "not-applicable",
    ratio.percentage, fils(0n)), trace: t.lines() };
  }
  const full = calculateGratuity(input.service, packs, ov);
  for (const l of full.trace) t.add(l);
  if (full.value.outcome !== "paid") {
    return { value: zero(full.value.reason, full.value.outcome,
      ratio.percentage, full.value.amount), trace: t.lines() };
  }
  const mode = roundingParam(selectPack(packs, input.service.lastWorkingDate),
    ov);
  const amount = mulDiv(full.value.amount, ratio.num, ratio.den, mode.v);
  t.add({ id: "labour.parttime.gratuity", label: "Part-time gratuity",
    formula: "full-time gratuity x contract hours / full-time hours",
    inputs: { fullTimeAmount: String(full.value.amount),
      percentage: ratio.percentage }, result: String(amount),
    rules: [mode.rule] });
  return { value: { amount, outcome: "paid", reason:
    full.value.reason, fullTimeAmount: full.value.amount,
  percentage: ratio.percentage, wording: GRATUITY_WORDING },
  trace: t.lines() };
}

