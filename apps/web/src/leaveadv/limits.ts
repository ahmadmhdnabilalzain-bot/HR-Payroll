import { fils, formatAed } from "@payroll/engine";
import type { AdvPolicy } from "./model";
import type { Say } from "./words";

/**
 * The client's limits as plain lines for the person asking. Two lines
 * hold an amount, so a screen puts the list through the Hide amounts
 * mask (`useMaskText`) before it shows it. `cap` is the person's own
 * limit in fils: 0 when none applies, null when it is not known.
 */
export function limitLines(say: Say, p: AdvPolicy, cap: number | null):
  string[] {
  const aed = (n: number): string => formatAed(fils(BigInt(n)));
  return [
    ...(p.maxPctBasic > 0 ? [say("form.limitPct",
      { pct: p.maxPctBasic })] : []),
    ...(p.maxAmount > 0 ? [say("form.limitCap",
      { cap: aed(p.maxAmount) })] : []),
    ...(cap !== null && cap > 0 ? [say("form.limitYours",
      { cap: aed(cap) })] : []),
    say("form.notice", { n: p.minNoticeDays }),
    say("form.recover", { n: p.maxRecoveryMonths }),
  ];
}
