import type { Db } from "../db/db";
import type { TenantCtx } from "../db/tenant";
import type { Enter } from "../http/context";

/** Pure: the start (Unix seconds) of the fixed window holding `nowMs`. */
export function windowStart(nowMs: number, windowSec: number): number {
  return Math.floor(nowMs / 1000 / windowSec) * windowSec;
}

/** True when the window's count already reached `limit` (no count). */
export async function rateExceeded(tx: Db, companyId: string,
  scope: string, key: string, limit: number, windowSec: number, now: Date)
  : Promise<boolean> {
  const [r] = await tx.query<{ count: number }>(
    `SELECT count FROM rate_counters WHERE company_id = $1 AND scope = $2
       AND key = $3 AND window_start = $4`,
    [companyId, scope, key, windowStart(now.getTime(), windowSec)]);
  return (r?.count ?? 0) >= limit;
}

export interface RateResult {
  allowed: boolean;
  remaining: number;
  resetAt: Date;
}

/**
 * Counts one use in a fixed window (product defaults, never provider
 * limits). Every call counts, allowed or not. Atomic under concurrency
 * (one upsert).
 */
export async function consumeRate(tx: Db, companyId: string, scope: string,
  key: string, limit: number, windowSec: number, now: Date)
  : Promise<RateResult> {
  const start = windowStart(now.getTime(), windowSec);
  const [r] = await tx.query<{ count: number }>(
    `INSERT INTO rate_counters (company_id, scope, key, window_start,
       count) VALUES ($1, $2, $3, $4, 1)
     ON CONFLICT (company_id, scope, key, window_start)
     DO UPDATE SET count = rate_counters.count + 1
     RETURNING count`, [companyId, scope, key, start]);
  const count = r!.count;
  return { allowed: count <= limit, remaining: Math.max(0, limit - count),
    resetAt: new Date((start + windowSec) * 1000) };
}

/** One count a transaction took, so it can be written again. */
export interface CountedUse {
  scope: string;
  key: string;
  limit: number;
  windowSec: number;
  at: Date;
}

/**
 * Runs `work` in the tenant's transaction. `note` records each count
 * the work took. If the transaction then fails (and rolls back, counts
 * included), each noted count is written again in a short transaction
 * of its own and the original error is rethrown, so work that failed
 * after counting still used up its allowance (LEDGER 24ai). A
 * transaction that commits is never counted twice.
 */
export async function countSurvivesFailure<T>(enter: Enter,
  t: TenantCtx, work: (tx: Db, note: (u: CountedUse) => void) =>
    Promise<T>): Promise<T> {
  const noted: CountedUse[] = [];
  try {
    return await enter(t, (tx) => {
      noted.length = 0;
      return work(tx, (u) => { noted.push(u); });
    });
  } catch (err) {
    if (noted.length > 0 && t.companyId !== null) {
      const c = t.companyId;
      await enter(t, async (tx) => {
        for (const u of noted) {
          await consumeRate(tx, c, u.scope, u.key, u.limit, u.windowSec,
            u.at);
        }
      }).catch(() => undefined);
    }
    throw err;
  }
}
