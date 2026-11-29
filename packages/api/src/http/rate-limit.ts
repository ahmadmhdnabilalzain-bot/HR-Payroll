import { consumeRate } from "../channels/rate";
import type { Db } from "../db/db";
import type { HandlerDeps } from "../deps";
import { ApiError } from "./errors";

/**
 * Per-user and per-company limits for signed-in calls, in the
 * database (`rate_counters`, fixed one-minute windows), so they hold
 * across API instances and restarts. The count is written by a route
 * gate (`register`'s last argument) in a short transaction of its own
 * that commits before the handler runs, so a request that is refused,
 * or that fails and rolls back, still counts (LEDGER 24ai; before, the
 * count rolled back with the request and a failing, expensive call was
 * never limited).
 */
const WINDOW_SEC = 60;

export interface Limit {
  name: string;
  perUser: number;
  perCompany: number;
}

/**
 * Counts one call. Over a limit it returns the 429 RATE_LIMITED error
 * (with Retry-After) for the caller to throw after the count committed.
 */
export async function rateLimit(tx: Db, deps: HandlerDeps,
  companyId: string, userId: string, l: Limit): Promise<ApiError | null> {
  const now = deps.now();
  const user = await consumeRate(tx, companyId, l.name, `u:${userId}`,
    l.perUser, WINDOW_SEC, now);
  const over = user.allowed ? await consumeRate(tx, companyId, l.name, "c",
    l.perCompany, WINDOW_SEC, now) : user;
  if (!over.allowed) {
    const e = new ApiError("RATE_LIMITED");
    e.retryAfterSeconds = Math.max(1,
      Math.ceil((over.resetAt.getTime() - now.getTime()) / 1000));
    return e;
  }
  return null;
}
