/**
 * The mail-path health record the sender writes and the monitor can read:
 * the time of the last successful cron send, how many messages are held,
 * and which message the "waiting to be sent" alert already went out for.
 * It is written only when it changes (KV free plan: 1,000 writes a day for
 * the whole account), so a quiet day writes nothing.
 */
import type { KvLike } from "./outbox";

const HEALTH_KEY = "health";

export interface Health {
  lastSentAt: number | null;
  held: number;
  staleAlertedId: string | null;
  /** Dead entries whose alert has not gone out (the sender lists `dead:` only when above 0). */
  deadPending: number;
}

export const EMPTY_HEALTH: Health = { lastSentAt: null, held: 0, staleAlertedId: null, deadPending: 0 };

export async function readHealth(kv: KvLike): Promise<Health> {
  const raw = await kv.get(HEALTH_KEY);
  if (raw === null) return EMPTY_HEALTH;
  try {
    const v = JSON.parse(raw) as Partial<Health>;
    return {
      lastSentAt: typeof v.lastSentAt === "number" ? v.lastSentAt : null,
      held: typeof v.held === "number" ? v.held : 0,
      staleAlertedId: typeof v.staleAlertedId === "string" ? v.staleAlertedId : null,
      deadPending: typeof v.deadPending === "number" ? v.deadPending : 0,
    };
  } catch {
    return EMPTY_HEALTH;
  }
}

/** Writes `next` only when it differs from `prev`. Returns whether it wrote. */
export async function writeHealthIfChanged(kv: KvLike, prev: Health, next: Health): Promise<boolean> {
  if (JSON.stringify(prev) === JSON.stringify(next)) return false;
  await kv.put(HEALTH_KEY, JSON.stringify(next));
  return true;
}
