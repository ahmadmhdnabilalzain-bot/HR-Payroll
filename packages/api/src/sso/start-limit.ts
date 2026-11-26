import { sha256Hex } from "../audit/canonical";
import { windowStart } from "../channels/rate";
import type { Db } from "../db/db";
import { ApiError } from "../http/errors";

/**
 * Re-review R2 (product defaults, per minute): anonymous login and
 * invite starts per client address; signed-in link starts per user;
 * and a service-wide ceiling for anonymous starts only, a circuit
 * breaker that never blocks a signed-in link start.
 */
export const SSO_START_LIMITS = { perAddress: 20, perUser: 20,
  loginCeiling: 6000 } as const;

async function count(tx: Db, bucket: string, now: Date): Promise<number> {
  const [r] = await tx.query<{ count: number }>(
    `INSERT INTO sso_start_counters (bucket, window_start, count)
     VALUES ($1, $2, 1) ON CONFLICT (bucket, window_start)
     DO UPDATE SET count = sso_start_counters.count + 1 RETURNING count`,
    [bucket, windowStart(now.getTime(), 60)]);
  return r!.count;
}

/** An anonymous start from `address` (null: unknown, one shared bucket). */
export async function limitLoginStart(tx: Db, address: string | null,
  now: Date): Promise<void> {
  const who = `login:${sha256Hex(address ?? "unknown").slice(0, 32)}`;
  const mine = await count(tx, who, now);
  const all = await count(tx, "login:*", now);
  if (mine > SSO_START_LIMITS.perAddress ||
    all > SSO_START_LIMITS.loginCeiling) throw new ApiError("RATE_LIMITED");
}

/** A signed-in link start by `userId`; never the anonymous ceiling. */
export async function limitLinkStart(tx: Db, userId: string, now: Date)
  : Promise<void> {
  if (await count(tx, `link:${userId}`, now) > SSO_START_LIMITS.perUser) {
    throw new ApiError("RATE_LIMITED");
  }
}
