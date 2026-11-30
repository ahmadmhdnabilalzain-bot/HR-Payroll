/**
 * Pure rules of staff chat: who may message whom, unread arithmetic, message text, mentions and
 * retention. No database access here, so every rule is unit-tested in rules.test.ts.
 */

/** Longest message accepted, in characters. Long enough for a paragraph or two, short enough for a phone. */
export const MAX_MESSAGE_LENGTH = 4000;
/** At most this many messages per person in the window below: stops a stuck key or a script flooding a group. */
export const RATE_LIMIT_MESSAGES = 20;
export const RATE_LIMIT_WINDOW_SECONDS = 30;
/** A sender may correct a message for this long; the original stays on record either way. */
export const EDIT_WINDOW_HOURS = 24;
/** Retention can never be set shorter than this (the owner's minimum). */
export const MIN_RETENTION_DAYS = 90;
export const MAX_RETENTION_DAYS = 3650;
/** Someone whose session was used within this many minutes is shown as active now. */
export const ACTIVE_NOW_MINUTES = 6;

export type CompanyScope = { userId: string; companyIds: readonly string[] };

/**
 * The messaging rule: two different people may message each other when they share at least one
 * company, or when both have a company that allows messaging across all group companies.
 */
export function canMessage(me: CompanyScope, them: CompanyScope, crossCompanyIds: ReadonlySet<string>): boolean {
  if (me.userId === them.userId) return false;
  const mine = new Set(me.companyIds);
  if (them.companyIds.some((id) => mine.has(id))) return true;
  const iMayCross = me.companyIds.some((id) => crossCompanyIds.has(id));
  const theyMayCross = them.companyIds.some((id) => crossCompanyIds.has(id));
  return iMayCross && theyMayCross;
}

/** The key that makes a direct conversation between two people unique, whoever starts it. */
export function directKeyOf(userA: string, userB: string): string {
  return [userA, userB].sort().join(":");
}

export type UnreadMessage = { seq: number; senderId: string; deleted: boolean };

/** Messages after `lastReadSeq`, not sent by `userId` and not deleted. */
export function unreadCount(messages: readonly UnreadMessage[], lastReadSeq: number, userId: string): number {
  return messages.filter((m) => m.seq > lastReadSeq && m.senderId !== userId && !m.deleted).length;
}

/** The read marker only moves forward: an old tab reporting an earlier message never "unreads" newer ones. */
export function advanceReadSeq(current: number, seen: number): number {
  return Math.max(current, Number.isFinite(seen) ? Math.floor(seen) : current);
}

/** Total for the top-bar badge: muted conversations do not count. */
export function totalUnread(rows: ReadonlyArray<{ unread: number; muted: boolean }>): number {
  return rows.reduce((total, row) => total + (row.muted ? 0 : Math.max(0, row.unread)), 0);
}

export type Reader = { userId: string; name: string; lastReadSeq: number };

/** Names of the other participants who have seen the message (for the "Seen by" line). */
export function seenBy(readers: readonly Reader[], message: { seq: number; senderId: string }): string[] {
  return readers.filter((r) => r.userId !== message.senderId && r.lastReadSeq >= message.seq).map((r) => r.name);
}

export type CleanText = { ok: true; text: string } | { ok: false; message: string };

/**
 * Plain text only: strips control characters (keeping new lines and tabs), trims, and folds runs
 * of blank lines. Text is stored as typed and always shown as text, never as HTML.
 */
export function cleanMessageText(raw: string): CleanText {
  const text = raw
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  if (!text) return { ok: false, message: "Type a message before sending." };
  if (text.length > MAX_MESSAGE_LENGTH) {
    return {
      ok: false,
      message: `Messages can be up to ${MAX_MESSAGE_LENGTH} characters; this one has ${text.length}. Split it in two.`,
    };
  }
  return { ok: true, text };
}

/** True when the person has already sent the maximum in the current window. */
export function isRateLimited(sentInWindow: number): boolean {
  return sentInWindow >= RATE_LIMIT_MESSAGES;
}

/** A message may be edited by its sender, within the edit window, while not deleted. */
export function canEditMessage(
  message: { senderId: string; createdAt: Date; deletedAt: Date | null },
  userId: string,
  now: Date,
): boolean {
  if (message.senderId !== userId || message.deletedAt) return false;
  return now.getTime() - message.createdAt.getTime() <= EDIT_WINDOW_HOURS * 3_600_000;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * User ids mentioned as "@Full Name" in `body`. Longer names are matched first so "@Ali Khan"
 * does not also mention "Ali"; a name must end at a word boundary ("@Ali" does not match "@Alison").
 */
export function findMentions(body: string, people: ReadonlyArray<{ userId: string; name: string }>): string[] {
  let remaining = body;
  const found: string[] = [];
  const byLength = [...people].filter((p) => p.name.trim()).sort((a, b) => b.name.length - a.name.length);
  for (const person of byLength) {
    const pattern = new RegExp(`@${escapeRegExp(person.name.trim())}(?![\\p{L}\\p{N}])`, "giu");
    if (!pattern.test(remaining)) continue;
    found.push(person.userId);
    remaining = remaining.replace(pattern, " ");
  }
  return [...new Set(found)];
}

export type RetentionChoice = "KEEP_ALWAYS" | "DAYS_90" | "YEAR_1" | "CUSTOM";

/** Number of days messages are kept, or null to keep them always. */
export function retentionDays(retention: RetentionChoice, customDays: number | null): number | null {
  switch (retention) {
    case "KEEP_ALWAYS":
      return null;
    case "DAYS_90":
      return 90;
    case "YEAR_1":
      return 365;
    case "CUSTOM":
      return Math.min(MAX_RETENTION_DAYS, Math.max(MIN_RETENTION_DAYS, Math.floor(customDays ?? MIN_RETENTION_DAYS)));
  }
}

/** Messages created before the returned moment are past retention; null means nothing is ever removed. */
export function retentionCutoff(retention: RetentionChoice, customDays: number | null, now: Date): Date | null {
  const days = retentionDays(retention, customDays);
  return days === null ? null : new Date(now.getTime() - days * 86_400_000);
}

/** Checks a custom retention period typed by an administrator. */
export function customRetentionError(days: number | null): string | null {
  if (days === null || !Number.isInteger(days)) return "Enter the number of days to keep messages, as a whole number.";
  if (days < MIN_RETENTION_DAYS) return `Messages must be kept for at least ${MIN_RETENTION_DAYS} days.`;
  if (days > MAX_RETENTION_DAYS) return `Enter at most ${MAX_RETENTION_DAYS} days, or choose "Keep always".`;
  return null;
}

/** "Active now", or how long ago the person last used the system. */
export function activityLabel(lastActiveAt: Date | null, now: Date): string {
  if (!lastActiveAt) return "Not active yet";
  const minutes = Math.floor((now.getTime() - lastActiveAt.getTime()) / 60_000);
  if (minutes < ACTIVE_NOW_MINUTES) return "Active now";
  if (minutes < 60) return `Active ${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `Active ${hours} h ago`;
  const days = Math.floor(hours / 24);
  return `Active ${days} day${days === 1 ? "" : "s"} ago`;
}
