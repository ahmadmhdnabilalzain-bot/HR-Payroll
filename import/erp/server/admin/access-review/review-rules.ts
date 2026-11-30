/**
 * Pure rules of access reviews and auditor access: the quarter under review, the default due date,
 * who signs off each person's access (never themselves), and the limits of temporary access.
 * Kept free of database imports so it can be unit-tested.
 */

/** "2026 Q4" for a date (UAE calendar). */
export function quarterLabel(date: Date): string {
  const uae = new Date(date.getTime() + 4 * 3_600_000);
  return `${uae.getUTCFullYear()} Q${Math.floor(uae.getUTCMonth() / 3) + 1}`;
}

/** Days reviewers get to sign off, by default. */
export const REVIEW_DAYS = 21;

/** A new quarterly review is due when no review has been started for the current quarter. */
export function quarterlyReviewDue(periodsStarted: readonly string[], now: Date): boolean {
  return !periodsStarted.includes(quarterLabel(now));
}

export type ReviewerChoice = {
  reviewerId: string;
  basis: "data owner" | "line manager" | "review owner" | "another administrator";
};

/**
 * Who signs off a person's access: the data owner of their role when the review goes to data owners,
 * else their manager (from the reporting line), else the person who started the review, else another
 * administrator of the company. Nobody reviews their own access; null when nobody else is available.
 */
export function chooseReviewer(
  subjectId: string,
  candidates: {
    dataOwnerId?: string | null;
    managerId: string | null;
    ownerId: string;
    administratorIds: readonly string[];
  },
): ReviewerChoice | null {
  if (candidates.dataOwnerId && candidates.dataOwnerId !== subjectId)
    return { reviewerId: candidates.dataOwnerId, basis: "data owner" };
  if (candidates.managerId && candidates.managerId !== subjectId)
    return { reviewerId: candidates.managerId, basis: "line manager" };
  if (candidates.ownerId !== subjectId) return { reviewerId: candidates.ownerId, basis: "review owner" };
  const other = candidates.administratorIds.find((id) => id !== subjectId);
  return other ? { reviewerId: other, basis: "another administrator" } : null;
}

/** Longest temporary (auditor) access, in days: an audit fieldwork season. */
export const MAX_AUDITOR_DAYS = 180;

/** Why an auditor access period is not acceptable, or null. */
export function auditorPeriodRefusal(expiresAt: Date, now: Date): string | null {
  const days = (expiresAt.getTime() - now.getTime()) / 86_400_000;
  if (days <= 0) return "Choose an end date in the future.";
  if (days > MAX_AUDITOR_DAYS)
    return `Auditor access can last at most ${MAX_AUDITOR_DAYS} days. Grant it again later if needed.`;
  return null;
}

/** True when temporary access has run out. */
export function accessExpired(expiresAt: Date | null, now: Date): boolean {
  return expiresAt !== null && expiresAt.getTime() <= now.getTime();
}

/** Rights an auditor role may hold: seeing, never changing. */
export function readOnlyRefusal(permissions: readonly string[]): string | null {
  const writes = permissions.filter(
    (p) => p === "*" || !(p.endsWith(".view") || p === "admin.audit" || p === "group.consolidated"),
  );
  return writes.length > 0
    ? `The auditor role must be read-only, but it holds ${writes.join(", ")}. Remove those rights on the Roles screen first.`
    : null;
}

/** The period label of a review that runs every `months` months: "2026-11", "2026 Q4", "2026 H2" or "2026". */
export function periodLabel(date: Date, months: number): string {
  const uae = new Date(date.getTime() + 4 * 3_600_000);
  const year = uae.getUTCFullYear();
  const month = uae.getUTCMonth();
  if (months === 1) return `${year}-${String(month + 1).padStart(2, "0")}`;
  if (months === 6) return `${year} H${month < 6 ? 1 : 2}`;
  if (months === 12) return String(year);
  return quarterLabel(date);
}

/** True when an open review item should be reminded again (never reminded, or not for `everyDays`). */
export function reminderDue(item: { remindedAt: Date | null; createdAt: Date }, everyDays: number, now: Date): boolean {
  const last = item.remindedAt ?? item.createdAt;
  return now.getTime() - last.getTime() >= everyDays * 86_400_000;
}

/** True when an open item is past the review's due date and has not been escalated yet. */
export function escalationDue(item: { escalatedAt: Date | null }, dueOn: Date, now: Date): boolean {
  return item.escalatedAt === null && now.getTime() > dueOn.getTime() + 86_400_000;
}
