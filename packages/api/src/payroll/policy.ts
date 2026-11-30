import {
  DEFAULT_PAYROLL_POLICY,
  type PolicyValues,
} from "@payroll/contract";
import type { OvertimeEntry } from "@payroll/engine";

/**
 * Pure: a company's payroll policy applied to recorded overtime before
 * the engine prices it. The default policy returns the entries as they
 * are. Absence is counted in whole days, so no minute rule applies to
 * it; the rates, divisors and caps are the engine's sourced rule-pack
 * values and are not policy.
 */
export interface FrozenPolicy extends PolicyValues {
  /** 0: no policy was set, these are the defaults. */
  version: number;
}

export const DEFAULT_POLICY: FrozenPolicy = {
  ...DEFAULT_PAYROLL_POLICY, version: 0 };

const MINUTES_IN_DAY = 1440;

/** The part of the policy that prices overtime. */
export type OvertimePolicy = Pick<PolicyValues, "overtimeMinMinutes" |
  "overtimeRoundMinutes" | "overtimeRounding">;

function rounded(m: number, p: OvertimePolicy): number {
  const step = p.overtimeRoundMinutes;
  const q = p.overtimeRounding === "down" ? Math.floor(m / step)
    : p.overtimeRounding === "up" ? Math.ceil(m / step)
      : Math.floor((m + step / 2) / step);
  return Math.min(q * step, MINUTES_IN_DAY);
}

export function applyOvertimePolicy(entries: readonly OvertimeEntry[],
  p: OvertimePolicy = DEFAULT_POLICY): OvertimeEntry[] {
  const out: OvertimeEntry[] = [];
  for (const e of entries) {
    if (e.minutes < p.overtimeMinMinutes) continue;
    const minutes = rounded(e.minutes, p);
    if (minutes < 1) continue;
    out.push({ date: e.date, minutes,
      nightMinutes: Math.min(e.nightMinutes, minutes) });
  }
  return out;
}
