/** What the monitor remembers between runs, in KV under the key "state". */
export interface State {
  status: "up" | "down";
  /** When the current status began (ms). */
  since: number;
  /** Failed runs in a row, counted until the site is called down. */
  failures: number;
  /** Healthy runs in a row while down, counted until it is called up. */
  successes: number;
}

export type Notice = "down" | "up" | null;

/**
 * Failed runs in a row before the site is called down: two runs, 5 to 10
 * minutes, so one slow answer does not send an e-mail.
 */
export const DOWN_AFTER = 2;

/** Healthy runs in a row before "back up": a flapping site stays "down". */
export const UP_AFTER = 2;

/**
 * The whole state machine. A notice is returned only when the status
 * changes: "down" once, "up" once. A first run with no history is assumed
 * up and says nothing. While the status just continues the state comes back
 * identical, so the caller writes nothing (KV free plan: 1,000 writes a day).
 */
export function decide(
  prev: State | null,
  healthy: boolean,
  now: number,
): { next: State; notice: Notice } {
  const before: State = prev ?? { status: "up", since: now, failures: 0, successes: 0 };
  const successes = before.successes ?? 0;
  if (healthy) {
    if (before.status === "up") return { next: { ...before, failures: 0, successes: 0 }, notice: null };
    if (successes + 1 >= UP_AFTER) {
      return { next: { status: "up", since: now, failures: 0, successes: 0 }, notice: "up" };
    }
    return { next: { ...before, successes: successes + 1 }, notice: null };
  }
  if (before.status === "down") return { next: { ...before, successes: 0 }, notice: null };
  const failures = before.failures + 1;
  if (failures >= DOWN_AFTER) {
    return { next: { status: "down", since: now, failures, successes: 0 }, notice: "down" };
  }
  return { next: { ...before, failures, successes: 0 }, notice: null };
}
