/** What the monitor remembers between runs, in KV under the key "state". */
export interface State {
  status: "up" | "down";
  /** When the current status began (ms). */
  since: number;
  /** Failed runs in a row, counted until the site is called down. */
  failures: number;
}

export type Notice = "down" | "up" | null;

/**
 * Failed runs in a row before the site is called down: two runs, 5 to 10
 * minutes, so one slow answer does not send an e-mail.
 */
export const DOWN_AFTER = 2;

/**
 * The whole state machine. A notice is returned only when the status
 * changes: "down" once, "up" once. A first run with no history is assumed
 * up and says nothing.
 */
export function decide(
  prev: State | null,
  healthy: boolean,
  now: number,
): { next: State; notice: Notice } {
  const before: State = prev ?? { status: "up", since: now, failures: 0 };
  if (healthy) {
    if (before.status === "down") return { next: { status: "up", since: now, failures: 0 }, notice: "up" };
    return { next: { status: "up", since: before.since, failures: 0 }, notice: null };
  }
  const failures = before.failures + 1;
  if (before.status === "up" && failures >= DOWN_AFTER) {
    return { next: { status: "down", since: now, failures }, notice: "down" };
  }
  return { next: { ...before, failures }, notice: null };
}
