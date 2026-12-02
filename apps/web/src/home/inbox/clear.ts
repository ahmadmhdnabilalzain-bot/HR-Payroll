/**
 * "Clear all" in the bell. Clearing removes a notification from the bell
 * only; it changes no record, and a cleared item can be shown again and
 * restored (the cleared ids are DemoState.notesCleared).
 *
 * What may be cleared: merely informational items (level "info"). An item
 * that waits for the person to act or decide (level "action" or
 * "warning") is never cleared by "Clear all": it stays until it is
 * decided or read on its own. When such items are still unread, "Clear
 * all" asks once first and says how many will stay.
 */

/** The notice fields the rule reads. */
export interface ClearableNote {
  id: string;
  level: string;
  unread: boolean;
}

/** A notice that still needs the person to act or decide. */
export const waitsForAction = (n: Pick<ClearableNote, "level">): boolean =>
  n.level === "action" || n.level === "warning";

/** What "Clear all" does to a list: the ids it clears, and the unread
 * items that stay and need a confirmation first. */
export interface ClearPlan {
  clear: string[];
  staying: string[];
  /** Staying items that are still unread: the reason to ask first. */
  stayingUnread: string[];
}

export function clearPlan(notes: readonly ClearableNote[]): ClearPlan {
  const clear = notes.filter((n) => !waitsForAction(n)).map((n) => n.id);
  const staying = notes.filter(waitsForAction);
  return { clear, staying: staying.map((n) => n.id),
    stayingUnread: staying.filter((n) => n.unread).map((n) => n.id) };
}
