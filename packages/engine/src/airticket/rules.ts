import { daysInMonth, formatIsoDate, parseIsoDate } from "../dates";
import { fils, type Fils } from "../money";

/**
 * Air ticket entitlement and allowance (EXP-017). Pure: dates are ISO
 * text passed in, money is whole fils, nothing reads a clock. The
 * allowance is a CONTRACT or client-policy term; the product holds no
 * rule of its own about what a ticket is worth. Forfeiture and cash in
 * lieu exist only when a client configures them (client policy, not law).
 */
export type AirticketCabin = "economy" | "business";

export interface AirticketCovered {
  self: boolean;
  spouse: boolean;
  children: number;
}

export interface AirticketTerms {
  /** A new allowance falls due every N months (12 = yearly). */
  everyMonths: number;
  cabin: AirticketCabin;
  /** Route or destination, as written in the contract. */
  route: string;
  /** The whole allowance for one cycle, for everyone covered, in fils. */
  allowance: Fils;
  covered: AirticketCovered;
  /** Client policy: accrual older than N months lapses. Null: never. */
  forfeitAfterMonths: number | null;
  /** Client policy: an unused balance may be paid out. Off by default. */
  cashInLieu: boolean;
}

/** Whole calendar months completed from `from` to `to` (0 if not yet). */
export function airticketMonthsBetween(from: string, to: string): number {
  const a = parseIsoDate(from);
  const b = parseIsoDate(to);
  let n = (b.y - a.y) * 12 + (b.m - a.m);
  // A start on the 31st completes its month on the last day of a
  // shorter month; otherwise the day of month must be reached.
  if (b.d < a.d && !(b.d === daysInMonth(b.y, b.m)
    && a.d > b.d)) n -= 1;
  return Math.max(0, n);
}

/** `iso` plus whole months; the day is kept or clamped to month end. */
export function airticketAddMonths(iso: string, months: number): string {
  const a = parseIsoDate(iso);
  const idx = a.y * 12 + (a.m - 1) + months;
  const y = Math.floor(idx / 12);
  const m = (idx % 12 + 12) % 12 + 1;
  return formatIsoDate({ y, m, d: Math.min(a.d, daysInMonth(y, m)) });
}

/** People covered by one allowance (self, spouse, children). */
export function airticketPeopleCovered(c: AirticketCovered): number {
  return (c.self ? 1 : 0) + (c.spouse ? 1 : 0) + Math.max(0, c.children);
}

export interface AirticketAccrual {
  /** Whole months completed since the start. */
  months: number;
  /** allowance x months / everyMonths, rounded down to the fil. */
  accrued: Fils;
  /** The allowance for one month, rounded down (for the working). */
  perMonth: Fils;
}

/** Accrual of the allowance in fils, month by month from the start. */
export function airticketAccrual(start: string, asOf: string,
  t: Pick<AirticketTerms, "allowance" | "everyMonths">): AirticketAccrual {
  const months = airticketMonthsBetween(start, asOf);
  const every = BigInt(Math.max(1, t.everyMonths));
  return { months, accrued: fils(t.allowance * BigInt(months) / every),
    perMonth: fils(t.allowance / every) };
}

/** Entitlement due dates: start + k x everyMonths, k >= 1. Those on or
 * before `asOf` (past) and the next one after it. */
export function airticketDueDates(start: string, asOf: string,
  everyMonths: number): { past: string[]; next: string } {
  const step = Math.max(1, everyMonths);
  const past: string[] = [];
  let k = 1;
  for (;;) {
    const on = airticketAddMonths(start, k * step);
    if (on > asOf) return { past, next: on };
    past.push(on);
    k += 1;
  }
}

/** A claim as the rules read it. `open` claims hold the balance back
 * until they are booked or declined. */
export interface AirticketClaimLine {
  amount: Fils;
  state: "open" | "booked" | "declined";
}

export interface AirticketBalance {
  accrual: AirticketAccrual;
  /** Accrual that lapsed under the client's forfeiture policy. */
  forfeited: Fils;
  /** Booked claims. */
  claimed: Fils;
  /** Claims still waiting for a sign off (held, not yet spent). */
  pending: Fils;
  /** What can still be claimed; never below zero. */
  available: Fils;
  /** Paid-out value of the balance, only when configured; else null. */
  cashInLieu: Fils | null;
}

const sum = (xs: readonly Fils[]): Fils =>
  fils(xs.reduce((a, b) => a + b, 0n));

export function airticketBalance(start: string, asOf: string,
  t: AirticketTerms, claims: readonly AirticketClaimLine[])
  : AirticketBalance {
  const accrual = airticketAccrual(start, asOf, t);
  const claimed = sum(claims.filter((c) => c.state === "booked")
    .map((c) => c.amount));
  const pending = sum(claims.filter((c) => c.state === "open")
    .map((c) => c.amount));
  let forfeited = fils(0n);
  if (t.forfeitAfterMonths !== null) {
    // Oldest accrual is used first: what accrued before the cut-off and
    // was not claimed has lapsed.
    const cut = airticketAddMonths(asOf, -t.forfeitAfterMonths);
    const old = cut < start ? fils(0n)
      : airticketAccrual(start, cut, t).accrued;
    forfeited = old > claimed ? fils(old - claimed) : fils(0n);
  }
  const left = accrual.accrued - forfeited - claimed - pending;
  const available = left > 0n ? fils(left) : fils(0n);
  return { accrual, forfeited, claimed, pending, available,
    cashInLieu: t.cashInLieu ? available : null };
}

/** Whether a claim of `amount` fits the available balance. */
export function airticketCanClaim(b: AirticketBalance, amount: Fils)
  : "ok" | "zero" | "over" {
  if (amount <= 0n) return "zero";
  return amount > b.available ? "over" : "ok";
}

/** The claim chain, in order; the last step is the booking. */
export const AIRTICKET_CHAIN = ["manager", "hr", "finance"] as const;
export type AirticketStep = (typeof AIRTICKET_CHAIN)[number];
export type AirticketClaimState =
  | "waiting-manager" | "waiting-hr" | "waiting-finance"
  | "ready-to-book" | "booked" | "declined";

export function airticketAfterSignOff(s: AirticketClaimState)
  : AirticketClaimState | null {
  switch (s) {
    case "waiting-manager": return "waiting-hr";
    case "waiting-hr": return "waiting-finance";
    case "waiting-finance": return "ready-to-book";
    default: return null;
  }
}

export const airticketIsOpen = (s: AirticketClaimState): boolean =>
  s !== "booked" && s !== "declined";

export const airticketLineState = (s: AirticketClaimState)
  : AirticketClaimLine["state"] =>
  s === "booked" ? "booked" : s === "declined" ? "declined" : "open";

/** One line of the accrual working, as plain numbers for an explain
 * drawer (the screen words them). */
export interface AirticketWorking {
  allowance: Fils;
  everyMonths: number;
  months: number;
  accrued: Fils;
  forfeited: Fils;
  claimed: Fils;
  pending: Fils;
  available: Fils;
}

export function airticketWorking(t: AirticketTerms, b: AirticketBalance)
  : AirticketWorking {
  return { allowance: t.allowance, everyMonths: t.everyMonths,
    months: b.accrual.months, accrued: b.accrual.accrued,
    forfeited: b.forfeited, claimed: b.claimed, pending: b.pending,
    available: b.available };
}
