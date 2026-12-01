import { MONTHLY_ALLOWANCE } from "./types";
import type { PointsData, PraiseGrant, Redemption, RewardItem }
  from "./types";

/**
 * Points, pure. Every figure here is points, never money. The month is
 * the first seven characters of the demo's date (never the machine's).
 */

export const monthOf = (iso: string): string => iso.slice(0, 7);

/** What a person may still give this month. */
export function allowanceLeft(d: PointsData, me: string, today: string)
  : number {
  const given = d.grants.filter((g) => g.from === me &&
    monthOf(g.on) === monthOf(today)).reduce((n, g) => n + g.points, 0);
  return Math.max(0, MONTHLY_ALLOWANCE - given);
}

/** Points received, all time. */
export const receivedOf = (d: PointsData, id: string): number =>
  d.grants.filter((g) => g.to === id).reduce((n, g) => n + g.points, 0);

/** Points spent on redemptions HR has signed off. */
export const spentOf = (d: PointsData, id: string): number =>
  d.redemptions.filter((r) => r.by === id && r.status === "signed-off")
    .reduce((n, r) => n + r.points, 0);

/** Points held by requests waiting for HR. */
export const heldOf = (d: PointsData, id: string): number =>
  d.redemptions.filter((r) => r.by === id && r.status === "requested")
    .reduce((n, r) => n + r.points, 0);

/** Balance: received less signed off. */
export const balanceOf = (d: PointsData, id: string): number =>
  receivedOf(d, id) - spentOf(d, id);

/** What a person may request now: balance less held requests. */
export const availableOf = (d: PointsData, id: string): number =>
  balanceOf(d, id) - heldOf(d, id);

export const gaveIn = (grants: readonly PraiseGrant[], id: string,
  month: string): number => grants.filter((g) => g.from === id &&
  monthOf(g.on) === month).reduce((n, g) => n + g.points, 0);

export const itemOf = (d: PointsData, id: string): RewardItem | undefined =>
  d.catalogue.find((x) => x.id === id);

export const requestsOf = (d: PointsData, id: string): Redemption[] =>
  d.redemptions.filter((r) => r.by === id);

/** Praise received by one person, newest first. */
export const grantsTo = (d: PointsData, id: string): PraiseGrant[] =>
  d.grants.filter((g) => g.to === id).sort((a, b) =>
    b.on.localeCompare(a.on) || b.id.localeCompare(a.id));
