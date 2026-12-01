/**
 * Recognition points and a small rewards catalogue. Points follow praise:
 * each person may give a monthly allowance of points to colleagues and
 * receives the points given to them. Points are NOT money: no cash, no
 * pay effect, nothing in the pay run or any headline figure. Redemption
 * is a request that HR signs off or declines. Plain data only; rules in
 * points/model.ts, state in points/state.ts.
 */

/** Points a person may give to colleagues in one calendar month. */
export const MONTHLY_ALLOWANCE = 100;

/** The points a praise post may carry (the giver chooses one). */
export const POINT_CHOICES: readonly number[] = [5, 10, 20];

/** Points given with one praise post. Its id is the post's id. */
export interface PraiseGrant {
  id: string;
  /** The recognition post this grant belongs to (engage kudos). */
  kudoId: string;
  from: string;
  to: string;
  points: number;
  /** ISO date on the demo's clock. */
  on: string;
}

export type RedeemStatus = "requested" | "signed-off" | "declined";

export interface Redemption {
  id: string;
  by: string;
  itemId: string;
  /** The cost in points, fixed when the request was made. */
  points: number;
  status: RedeemStatus;
  on: string;
  decidedBy?: string;
  decidedOn?: string;
  /** Why HR declined (empty when signed off). */
  reason?: string;
}

/** A catalogue item. Its cost is in points only; never money. */
export interface RewardItem {
  id: string;
  name: string;
  description: string;
  points: number;
  active: boolean;
}

export type ReportStatus = "open" | "resolved";

/** A misuse report on a praise post, made by any person, read by HR. */
export interface MisuseReport {
  id: string;
  by: string;
  kudoId: string;
  reason: string;
  on: string;
  status: ReportStatus;
  resolvedBy?: string;
  resolution?: string;
}

export interface PointsData {
  grants: PraiseGrant[];
  redemptions: Redemption[];
  catalogue: RewardItem[];
  reports: MisuseReport[];
  /** Counter for new ids, made in the reducer. */
  next: number;
}
