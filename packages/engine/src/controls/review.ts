import { addDays, daysBetween, parseIsoDate } from "../dates";
import { EngineError } from "../errors";
import { requireParam } from "../rules/select";
import type { ParamValue, RulePack } from "../rules/types";

/** The review settings of a pack, read once. */
export interface ReviewSettings {
  reviewDays: number;
  everyMonths: number;
  staleSignInDays: number;
  reminderEveryDays: number;
  maxAuditorDays: number;
  readOnlyPermissions: readonly string[];
}

type Ov = Record<string, ParamValue> | undefined;

function num(pack: RulePack, key: string, ov: Ov): number {
  const v = requireParam(pack, key, ov).value;
  if (typeof v !== "number" || !Number.isSafeInteger(v) || v < 1) {
    throw new EngineError("INVALID_PARAM",
      `param ${key} must be a whole number of at least 1`,
      { key, value: String(v) });
  }
  return v;
}

export function reviewSettings(pack: RulePack, ov?: Ov): ReviewSettings {
  const ro = requireParam(pack, "readOnlyPermissions", ov).value;
  return { reviewDays: num(pack, "reviewDays", ov),
    everyMonths: num(pack, "reviewEveryMonths", ov),
    staleSignInDays: num(pack, "staleSignInDays", ov),
    reminderEveryDays: num(pack, "reminderEveryDays", ov),
    maxAuditorDays: num(pack, "maxAuditorDays", ov),
    readOnlyPermissions: String(ro).split(",").map((x) => x.trim())
      .filter((x) => x !== "") };
}

/** "2026-11", "2026 Q4", "2026 H2" or "2026" for a review every n months. */
export function periodLabel(date: string, months: number): string {
  const { y, m } = parseIsoDate(date);
  if (months === 1) return `${y}-${String(m).padStart(2, "0")}`;
  if (months === 6) return `${y} H${m <= 6 ? 1 : 2}`;
  if (months === 12) return String(y);
  return `${y} Q${Math.floor((m - 1) / 3) + 1}`;
}

/** Due when no review was started for the period holding `today`. */
export function reviewDue(periodsStarted: readonly string[], today: string,
  months: number): boolean {
  return !periodsStarted.includes(periodLabel(today, months));
}

/** The default date reviewers must sign off by. */
export const reviewDueOn = (startedOn: string, days: number): string =>
  addDays(startedOn, days);

export type ReviewerBasis = "DATA_OWNER" | "LINE_MANAGER" | "REVIEW_OWNER" |
  "OTHER_ADMINISTRATOR";

export interface ReviewerChoice { reviewerId: string; basis: ReviewerBasis }

/** Who signs off a person's access: never the person; null if no one. */
export function chooseReviewer(subjectId: string, c: {
  dataOwnerId?: string | null; managerId: string | null; ownerId: string;
  administratorIds: readonly string[];
}): ReviewerChoice | null {
  if (c.dataOwnerId && c.dataOwnerId !== subjectId) {
    return { reviewerId: c.dataOwnerId, basis: "DATA_OWNER" };
  }
  if (c.managerId && c.managerId !== subjectId) {
    return { reviewerId: c.managerId, basis: "LINE_MANAGER" };
  }
  if (c.ownerId !== subjectId) {
    return { reviewerId: c.ownerId, basis: "REVIEW_OWNER" };
  }
  const other = c.administratorIds.find((id) => id !== subjectId);
  return other === undefined ? null
    : { reviewerId: other, basis: "OTHER_ADMINISTRATOR" };
}

/** Why temporary access is refused, or null when it is acceptable. */
export function auditorPeriodRefusal(expiresOn: string, today: string,
  maxDays: number): "AUDITOR_END_NOT_FUTURE" | "AUDITOR_TOO_LONG" | null {
  const days = daysBetween(today, expiresOn);
  if (days <= 0) return "AUDITOR_END_NOT_FUTURE";
  return days > maxDays ? "AUDITOR_TOO_LONG" : null;
}

/** True when temporary access has run out (its last day has passed). */
export const accessExpired = (expiresOn: string | null,
  today: string): boolean => expiresOn !== null && expiresOn <= today;

/** Permissions an auditor role holds that are not read-only. */
export function readOnlyViolations(permissions: readonly string[],
  allowed: readonly string[]): string[] {
  return permissions.filter((p) => p === "*" ||
    !(p.endsWith(".view") || allowed.includes(p)));
}

/** An open item is reminded again after `everyDays` quiet days. */
export function reminderDue(item: { remindedOn: string | null;
  createdOn: string }, everyDays: number, today: string): boolean {
  return daysBetween(item.remindedOn ?? item.createdOn, today) >=
    everyDays;
}

/** Past the due date by a full day and not yet escalated. */
export const escalationDue = (item: { escalatedOn: string | null },
  dueOn: string, today: string): boolean =>
  item.escalatedOn === null && daysBetween(dueOn, today) > 1;

export interface AccessAccount {
  id: string;
  roleIds: readonly string[];
  createdOn: string;
  lastSignInOn: string | null;
  lastReviewedOn: string | null;
}

export type DueReason = "NEVER_SIGNED_IN" | "STALE" | "NOT_REVIEWED";

export interface DueAccount { id: string; reason: DueReason;
  /** Days since the last sign-in, or since creation when never. */
  days: number }

/**
 * Accounts a review must look at: never signed in, no sign-in for the
 * stale limit, or not reviewed in the current period. Stale and unused
 * come first, then the rest, each in input order.
 */
export function accountsDue(accounts: readonly AccessAccount[],
  s: ReviewSettings, today: string): DueAccount[] {
  const period = periodLabel(today, s.everyMonths);
  const out: DueAccount[] = [];
  for (const a of accounts) {
    const seen = a.lastSignInOn ?? a.createdOn;
    const days = daysBetween(seen.slice(0, 10), today);
    const reviewed = a.lastReviewedOn !== null &&
      periodLabel(a.lastReviewedOn, s.everyMonths) === period;
    if (a.lastSignInOn === null) {
      out.push({ id: a.id, reason: "NEVER_SIGNED_IN", days });
    } else if (days >= s.staleSignInDays) {
      out.push({ id: a.id, reason: "STALE", days });
    } else if (!reviewed) {
      out.push({ id: a.id, reason: "NOT_REVIEWED", days });
    }
  }
  const rank = (d: DueAccount): number => d.reason === "NOT_REVIEWED" ? 1 : 0;
  return out.map((d, i) => ({ d, i }))
    .sort((x, y) => rank(x.d) - rank(y.d) || x.i - y.i).map((x) => x.d);
}

export type ReviewOutcome = "KEEP" | "NARROW" | "REMOVE";

export interface OutcomeCounts { keep: number; narrow: number;
  remove: number; open: number }

/** Counts of decisions; `open` are accounts with no decision yet. */
export function summariseOutcomes(accountIds: readonly string[],
  decisions: Readonly<Record<string, ReviewOutcome>>): OutcomeCounts {
  const n: OutcomeCounts = { keep: 0, narrow: 0, remove: 0, open: 0 };
  for (const id of accountIds) {
    const d = Object.hasOwn(decisions, id) ? decisions[id] : undefined;
    if (d === "KEEP") n.keep += 1;
    else if (d === "NARROW") n.narrow += 1;
    else if (d === "REMOVE") n.remove += 1;
    else n.open += 1;
  }
  return n;
}

/** A review may be signed off once no account is open. */
export const reviewComplete = (c: OutcomeCounts): boolean => c.open === 0;
