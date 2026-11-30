import { EngineError } from "@payroll/engine";
import { whole } from "./routing";

/** One shift or run of a work centre. */
export interface OeeLog {
  plannedMin: number;
  downMin: number;
  idealMinPerUnit: number;
  units: number;
  good: number;
}

/** Each part in basis points (10000 = 100%). */
export interface OeeResult {
  availability: number;
  performance: number;
  quality: number;
  oee: number;
}

const bp = (n: bigint, d: bigint): number =>
  Number((2n * n * 10000n + d) / (2n * d));

function core(plannedMin: number, downMin: number, idealTotal: number,
  units: number, good: number): OeeResult {
  whole(plannedMin, "plannedMin");
  whole(downMin, "downMin");
  whole(idealTotal, "idealTotal");
  whole(units, "units");
  whole(good, "good");
  if (plannedMin <= 0) {
    throw new EngineError("BAD_OEE", "planned time must be above zero");
  }
  if (downMin > plannedMin || good > units) {
    throw new EngineError("BAD_OEE", "down time or good units too high");
  }
  const run = BigInt(plannedMin - downMin);
  const availability = bp(run, BigInt(plannedMin));
  // Ideal time cannot beat the clock: capped so a miscount is not >100%.
  const performance = run === 0n ? 0
    : Math.min(10000, bp(BigInt(idealTotal), run));
  const quality = units === 0 ? 0 : bp(BigInt(good), BigInt(units));
  const oee = Number((BigInt(availability) * BigInt(performance) *
    BigInt(quality) * 2n + 10n ** 8n) / (2n * 10n ** 8n));
  return { availability, performance, quality, oee };
}

export const oee = (l: OeeLog): OeeResult =>
  core(l.plannedMin, l.downMin,
    whole(l.idealMinPerUnit, "idealMinPerUnit") * l.units, l.units, l.good);

/** Many logs together: minutes and units add, ideal time is weighted. */
export function oeeOf(logs: readonly OeeLog[]): OeeResult {
  let p = 0, d = 0, i = 0, u = 0, g = 0;
  for (const l of logs) {
    whole(l.idealMinPerUnit, "idealMinPerUnit");
    p += l.plannedMin; d += l.downMin; u += l.units; g += l.good;
    i += l.idealMinPerUnit * l.units;
  }
  return core(p, d, i, u, g);
}
