import type { ChatParams } from "./params";

/**
 * Pure rules of staff chat: who may message whom, unread arithmetic,
 * message text, mentions and retention. No database, no wording:
 * problems come back as stable codes plus params.
 */
export type CompanyScope = { userId: string; companyIds: readonly string[] };

/**
 * Two different people may message each other when they share a
 * company, or when both have a company that allows messaging across
 * all group companies.
 */
export function canMessage(
  me: CompanyScope,
  them: CompanyScope,
  crossCompanyIds: ReadonlySet<string>,
): boolean {
  if (me.userId === them.userId) return false;
  const mine = new Set(me.companyIds);
  if (them.companyIds.some((id) => mine.has(id))) return true;
  const iMayCross = me.companyIds.some((id) => crossCompanyIds.has(id));
  const theyMayCross = them.companyIds.some((id) => crossCompanyIds.has(id));
  return iMayCross && theyMayCross;
}

/** The key that makes a direct conversation unique, whoever starts it. */
export function directKeyOf(userA: string, userB: string): string {
  return [userA, userB].sort().join(":");
}

export type UnreadMessage = { seq: number; senderId: string; deleted: boolean };

/** Messages after `lastReadSeq`, not sent by `userId`, not deleted. */
export function unreadCount(
  messages: readonly UnreadMessage[],
  lastReadSeq: number,
  userId: string,
): number {
  return messages.filter((m) =>
    m.seq > lastReadSeq && m.senderId !== userId && !m.deleted).length;
}

/** The read marker only moves forward. */
export function advanceReadSeq(current: number, seen: number): number {
  return Math.max(current, Number.isFinite(seen) ? Math.floor(seen) : current);
}

/** Badge total: muted conversations do not count. */
export function totalUnread(
  rows: ReadonlyArray<{ unread: number; muted: boolean }>,
): number {
  return rows.reduce((t, r) => t + (r.muted ? 0 : Math.max(0, r.unread)), 0);
}

export type Reader = { userId: string; name: string; lastReadSeq: number };

/** Names of the other participants who have seen the message. */
export function seenBy(
  readers: readonly Reader[],
  message: { seq: number; senderId: string },
): string[] {
  return readers
    .filter((r) => r.userId !== message.senderId &&
      r.lastReadSeq >= message.seq)
    .map((r) => r.name);
}

export type Problem = { code: string; params: Record<string, string> };
export type CleanText = { ok: true; text: string } | ({ ok: false } & Problem);

/**
 * Plain text only: strips control characters (keeping new lines and
 * tabs), trims, folds runs of blank lines. Always shown as text.
 */
export function cleanMessageText(raw: string, p: ChatParams): CleanText {
  const text = raw
    .replace(/\r\n?/g, "\n")
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  if (!text) return { ok: false, code: "CHAT_EMPTY", params: {} };
  if (text.length > p.maxMessageLength) {
    return { ok: false, code: "CHAT_TOO_LONG", params: {
      max: String(p.maxMessageLength), length: String(text.length) } };
  }
  return { ok: true, text };
}

/** True when the person has sent the maximum in the current window. */
export function isRateLimited(sentInWindow: number, p: ChatParams): boolean {
  return sentInWindow >= p.rateLimitMessages;
}

/** A sender may edit within the edit window, while not deleted. */
export function canEditMessage(
  message: {
    senderId: string; createdAtMs: number; deletedAtMs: number | null;
  },
  userId: string,
  nowMs: number,
  p: ChatParams,
): boolean {
  if (message.senderId !== userId || message.deletedAtMs !== null) {
    return false;
  }
  const age = nowMs - message.createdAtMs;
  return age <= p.editWindowHours * 3_600_000;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * User ids mentioned as "@Full Name". Longer names match first so
 * "@Ali Khan" does not also mention "Ali"; a name must end at a word
 * boundary ("@Ali" does not match "@Alison").
 */
export function findMentions(
  body: string,
  people: ReadonlyArray<{ userId: string; name: string }>,
): string[] {
  let remaining = body;
  const found: string[] = [];
  const byLength = [...people].filter((p) => p.name.trim())
    .sort((a, b) => b.name.length - a.name.length);
  for (const person of byLength) {
    const pattern = new RegExp(
      `@${escapeRegExp(person.name.trim())}(?![\\p{L}\\p{N}])`, "giu");
    if (!pattern.test(remaining)) continue;
    found.push(person.userId);
    remaining = remaining.replace(pattern, " ");
  }
  return [...new Set(found)];
}

export type RetentionChoice = "KEEP_ALWAYS" | "DAYS_90" | "YEAR_1" | "CUSTOM";

/** Days messages are kept, or null to keep them always. */
export function retentionDays(
  retention: RetentionChoice,
  customDays: number | null,
  p: ChatParams,
): number | null {
  switch (retention) {
    case "KEEP_ALWAYS": return null;
    case "DAYS_90": return 90;
    case "YEAR_1": return 365;
    case "CUSTOM":
      return Math.min(p.maxRetentionDays, Math.max(p.minRetentionDays,
        Math.floor(customDays ?? p.minRetentionDays)));
  }
}

/** Messages before the returned moment are past retention. */
export function retentionCutoff(
  retention: RetentionChoice,
  customDays: number | null,
  nowMs: number,
  p: ChatParams,
): number | null {
  const days = retentionDays(retention, customDays, p);
  return days === null ? null : nowMs - days * 86_400_000;
}

/** Checks a custom retention period typed by an administrator. */
export function customRetentionProblem(
  days: number | null,
  p: ChatParams,
): Problem | null {
  if (days === null || !Number.isInteger(days)) {
    return { code: "CHAT_RETENTION_WHOLE", params: {} };
  }
  if (days < p.minRetentionDays) {
    return { code: "CHAT_RETENTION_MIN",
      params: { min: String(p.minRetentionDays) } };
  }
  if (days > p.maxRetentionDays) {
    return { code: "CHAT_RETENTION_MAX",
      params: { max: String(p.maxRetentionDays) } };
  }
  return null;
}

/** Activity as a code plus params: now, minutes, hours or days ago. */
export function activityLabel(
  lastActiveAtMs: number | null,
  nowMs: number,
  p: ChatParams,
): Problem {
  if (lastActiveAtMs === null) return { code: "CHAT_ACTIVE_NEVER", params: {} };
  const minutes = Math.floor((nowMs - lastActiveAtMs) / 60_000);
  if (minutes < p.activeNowMinutes) {
    return { code: "CHAT_ACTIVE_NOW", params: {} };
  }
  if (minutes < 60) {
    return { code: "CHAT_ACTIVE_MINUTES", params: { n: String(minutes) } };
  }
  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    return { code: "CHAT_ACTIVE_HOURS", params: { n: String(hours) } };
  }
  const days = String(Math.floor(hours / 24));
  return { code: "CHAT_ACTIVE_DAYS", params: { n: days } };
}
