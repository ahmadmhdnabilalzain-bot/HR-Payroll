import { EngineError } from "../errors";

/** Contract and full-time hours a week; the full-time figure is the
 * company's own. */
export interface PartTimeHours {
  contractHoursPerWeek: number;
  fullTimeHoursPerWeek: number;
}

/** The part-time ratio as an exact fraction of hundredths of an hour. */
export interface HoursRatio {
  num: bigint;
  den: bigint;
  /** ER Art 18: hours x 100 / full-time hours, to two decimals. */
  percentage: string;
}

function centi(hours: number, field: string): bigint {
  const scaled = Math.round(hours * 100);
  if (!Number.isFinite(hours) || hours <= 0 ||
    Math.abs(scaled - hours * 100) > 1e-6) {
    throw new EngineError("INVALID_HOURS",
      `${field} must be above 0 with at most two decimals`,
      { field, value: String(hours) });
  }
  return BigInt(scaled);
}

function fixed2(hundredths: bigint): string {
  const frac = String(hundredths % 100n).padStart(2, "0");
  return `${hundredths / 100n}.${frac}`;
}

export function hoursRatio(h: PartTimeHours): HoursRatio {
  const num = centi(h.contractHoursPerWeek, "contractHoursPerWeek");
  const den = centi(h.fullTimeHoursPerWeek, "fullTimeHoursPerWeek");
  if (num > den) {
    throw new EngineError("NOT_PART_TIME",
      "contract hours are more than the full-time hours",
      { contract: String(h.contractHoursPerWeek),
        fullTime: String(h.fullTimeHoursPerWeek) });
  }
  return { num, den, percentage: fixed2(num * 10000n / den) };
}

/** Working days a week when each day counts at most `perDay` hours. */
export function equivalentDays(h: PartTimeHours, perDay: number): string {
  const num = centi(h.contractHoursPerWeek, "contractHoursPerWeek");
  return fixed2(num / BigInt(perDay));
}
