import { EMPTY_HEALTH, readHealth, writeHealthIfChanged, type Health } from "../../../src/lib/health";
import { log } from "../../../src/lib/log";
import {
  STALE_MS,
  createdAt,
  heldSummary,
  markAlerted,
  sweep,
  type KvLike,
  type Message,
  type SendResult,
  type SweepResult,
} from "../../../src/lib/outbox";
import { composeAlert, composeEmail } from "./compose";
import { recipientFrom } from "./config";
import { parsePayload } from "./payload";
import { deliver } from "./send";
import type { Env } from "./types";

const NOTHING: SweepResult = { tried: 0, sent: 0, failed: 0, listed: 0, abandoned: [], deleteFailed: 0, kvErrors: 0 };
const EMPTY_SUMMARY = { count: 0, oldestId: null, oldestAgeMs: 0 };

/**
 * The 5-minute cron: delivers messages the Function left in the outbox
 * (older than 2 minutes, at most 20, one attempt each), then sends the two
 * alerts (a message given up on; the oldest held message older than 15
 * minutes) and records the health. The rate limit is not applied here:
 * each message was counted when the visitor sent it.
 */
export async function runSweep(env: Env, now: number): Promise<SweepResult> {
  const kv = env.OUTBOX;
  if (kv === undefined) return NOTHING;
  const health = await safely(() => readHealth(kv), EMPTY_HEALTH);
  const result = await sweep(kv, (message, id) => sendHeld(env, message, id), now);
  const next = await alertAndSummarise(env, kv, result, health, now);
  await safely(() => writeHealthIfChanged(kv, health, next), false);
  log("info", "contact.sweep", "cron", { ...result, abandoned: result.abandoned.length });
  return result;
}

async function sendHeld(env: Env, message: Message, id: string): Promise<SendResult> {
  const payload = parsePayload(message);
  const to = recipientFrom(env);
  if (!payload.ok || !to.ok) return "failed";
  // The mail carries the time the visitor wrote (in the key), not the cron time.
  const mail = composeEmail(payload.value, to.value, new Date(createdAt(id)));
  // The held key is only a time and a random id: safe to use as the request id.
  return (await deliver(env.EMAIL, mail, id)) === "sent" ? "sent" : "failed";
}

/** Sends the alerts that are due and returns the health record to keep. */
async function alertAndSummarise(
  env: Env,
  kv: KvLike,
  result: SweepResult,
  health: Health,
  now: number,
): Promise<Health> {
  const to = recipientFrom(env);
  // An empty listing needs no second list (KV free plan: 1,000 lists a day).
  const empty = result.listed === 0 && result.kvErrors === 0;
  const summary = empty ? EMPTY_SUMMARY : await safely(() => heldSummary(kv, now), null);
  if (summary === null) return health;
  let staleAlertedId = summary.oldestId === null ? null : health.staleAlertedId;
  if (to.ok) {
    await alertUndelivered(env, kv, to.value, result.abandoned, now);
    if (await alertWaiting(env, to.value, summary, health, now)) staleAlertedId = summary.oldestId;
  }
  return {
    lastSentAt: result.sent > 0 ? now : health.lastSentAt,
    held: summary.count,
    staleAlertedId,
  };
}

/** One alert for the messages given up on; they are marked only once it went. */
async function alertUndelivered(env: Env, kv: KvLike, to: string, ids: string[], now: number): Promise<void> {
  if (ids.length === 0) return;
  const mail = composeAlert("undelivered", to, ids.length, new Date(now));
  if ((await deliver(env.EMAIL, mail, "alert-undelivered")) === "sent") await markAlerted(kv, ids);
}

/** One alert per stuck message once it is older than 15 minutes. True when sent. */
async function alertWaiting(
  env: Env,
  to: string,
  summary: { count: number; oldestId: string | null; oldestAgeMs: number },
  health: Health,
  now: number,
): Promise<boolean> {
  if (summary.oldestId === null || summary.oldestAgeMs <= STALE_MS) return false;
  if (summary.oldestId === health.staleAlertedId) return false;
  const minutes = Math.floor(summary.oldestAgeMs / 60_000);
  const mail = composeAlert("waiting", to, summary.count, new Date(now), minutes);
  return (await deliver(env.EMAIL, mail, "alert-waiting")) === "sent";
}

/** A KV or mail error in the bookkeeping must never fail the run. */
async function safely<T>(run: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await run();
  } catch {
    return fallback;
  }
}
