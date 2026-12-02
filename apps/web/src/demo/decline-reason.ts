/**
 * The reason a manager or HR gives when they decline a leave request.
 * One rule for the store, the sheet that asks for it and the tests:
 * plain text, 3 to 200 characters once the ends are trimmed. The text
 * is stored trimmed. No imports, so the store can use it without a
 * cycle.
 */
export const DECLINE_REASON_MIN = 3;
export const DECLINE_REASON_MAX = 200;

/** The reason as it is stored: the ends trimmed, nothing else. */
export function cleanReason(text: string): string {
  return text.trim();
}

/** Its length in characters (code points), as a reader counts them. */
export function reasonLength(text: string): number {
  return Array.from(cleanReason(text)).length;
}

/**
 * True when the text may be stored as the reason for a decline. Anything
 * that is not a string (a caller that left the reason out) is refused.
 */
export function isDeclineReason(text: unknown): text is string {
  if (typeof text !== "string") return false;
  const n = reasonLength(text);
  return n >= DECLINE_REASON_MIN && n <= DECLINE_REASON_MAX;
}

/**
 * The reason stored for an item, or null when it has none. Seeded
 * declines carry no reason and show none: never invent one.
 */
export function reasonOf(reasons: Readonly<Record<string, string>>,
  id: string): string | null {
  return Object.prototype.hasOwnProperty.call(reasons, id)
    ? reasons[id] ?? null : null;
}
