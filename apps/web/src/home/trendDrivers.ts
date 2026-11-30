/** One person's change in net pay against the month before. */
export interface Mover { employeeId: string; change: bigint }

/**
 * The people named beside a change (the biggest by size, at most
 * `limit`) and the one reconciling row, "Other changes": the change
 * less what the named people show, so the rows always add up to the
 * headline change. `other` is null when nothing is left over.
 */
export function driverRows<T extends Mover>(change: bigint,
  changes: readonly T[], limit: number): { named: T[]; other: bigint | null } {
  const abs = (n: bigint): bigint => (n < 0n ? -n : n);
  const named = [...changes].sort((a, b) =>
    Number(abs(b.change) - abs(a.change))).slice(0, limit);
  const rest = change - named.reduce((n, d) => n + d.change, 0n);
  return { named, other: rest === 0n ? null : rest };
}
