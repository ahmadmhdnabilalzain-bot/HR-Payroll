import { syncRun, type SyncInput, type SyncResult } from "./sync";

/**
 * Retry of a failed sync run: the same span (cursor and `until`)
 * tried again with the next attempt number. A run may be tried at most
 * MAX_SYNC_ATTEMPTS times; the waits are a suggestion for a scheduler,
 * never slept on here (no timer, no clock).
 */
export const MAX_SYNC_ATTEMPTS = 4;
/** Minutes to wait before attempt 2, 3 and 4. */
export const RETRY_WAIT_MINUTES: readonly number[] = [1, 5, 15];

export interface RetryPlan {
  canRetry: boolean;
  nextAttempt: number;
  /** Minutes a scheduler should wait first; null when no retry. */
  waitMinutes: number | null;
}

/** Whether a run that failed on `attempt` may be tried again. */
export function retryPlan(attempt: number): RetryPlan {
  const canRetry = Number.isInteger(attempt) && attempt >= 1 &&
    attempt < MAX_SYNC_ATTEMPTS;
  return { canRetry, nextAttempt: attempt + 1,
    waitMinutes: canRetry ? RETRY_WAIT_MINUTES[attempt - 1]! : null };
}

/** Tries a failed run again; throws when it may not. */
export function retrySync(input: SyncInput, failed: SyncResult)
  : SyncResult {
  if (failed.status !== "failed") {
    throw new Error("retrySync: only a failed run is retried");
  }
  const plan = retryPlan(failed.attempt);
  if (!plan.canRetry) throw new Error("retrySync: no attempts left");
  return syncRun({ ...input, cursor: failed.cursor,
    attempt: plan.nextAttempt });
}
