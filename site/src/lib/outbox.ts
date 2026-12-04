/**
 * A small outbox in Cloudflare KV. The Pages Function writes each valid
 * message here before it answers, so a request is never lost while the
 * e-mail is on its way; the sender's cron sweeps what is still there.
 *
 * Two prefixes. `msg:<created ms, 15 digits>-<uuid>` holds only messages
 * that are still being tried (so "the oldest `msg:` key is old" means the
 * mail path is stuck). A message that fails MAX_ATTEMPTS times is moved to
 * `dead:<same id>`: same value, same absolute expiry, never sent again, kept
 * until it expires 7 days after it was written so the owner can read it in
 * the dashboard. A sent entry whose delete keeps failing is moved there too
 * (already alerted). If the `msg:` delete fails after the move, a `buried`
 * marker stops it being sent or counted again until the delete works.
 *
 * Keys list in time order, so a sweep reads the oldest first and stops at
 * the first one that is too new. The key carries the time the visitor
 * wrote; a later send uses it.
 * Value: JSON `{ message, claimedAt, attempts, sentAt, alerted, buried }`.
 *
 * Retries back off: the wait after try n is 10 min x 2^(n-1), capped at 12
 * hours, so ten tries span about two days. The 10-minute claim is the first
 * step of that wait and the guard against two senders at once. KV is not
 * atomic, so the claim narrows the window rather than closing it; the
 * 2-minute minimum age (the Function finishes in seconds) keeps the two
 * senders apart in practice. After a good send whose delete fails the entry
 * is marked `sentAt`, and no run sends it again.
 */
import { log } from "./log";

/** The part of a KV namespace the outbox uses. */
export interface KvLike {
  get(key: string): Promise<string | null>;
  put(key: string, value: string, options?: { expiration?: number }): Promise<void>;
  delete(key: string): Promise<void>;
  list(options: { prefix: string; limit: number }): Promise<{ keys: { name: string }[] }>;
}

export const TTL_SECONDS = 7 * 24 * 3600;
/** The sweep leaves a message alone until it is this old. */
export const MIN_AGE_MS = 2 * 60_000;
/** A claim holds the message this long against other senders. */
export const CLAIM_MS = 10 * 60_000;
/** The longest wait between two tries. */
export const BACKOFF_MAX_MS = 12 * 3600_000;
export const MAX_PER_SWEEP = 20;
/** Tries before a message is moved to `dead:` and left alone. */
export const MAX_ATTEMPTS = 10;
/** A held message older than this is "not draining". */
export const STALE_MS = 15 * 60_000;
/** How many dead entries one listing opens. */
const DEAD_READS = 100;

const PREFIX = "msg:";
const DEAD_PREFIX = "dead:";

/** The stored message; the outbox does not look inside it. */
export type Message = { name: string } & Record<string, unknown>;

export type SendResult = "sent" | "failed";

interface Entry {
  message: Message;
  claimedAt: number | null;
  /** Tries started. */
  attempts: number;
  /** Set when the send worked but the delete did not. */
  sentAt: number | null;
  /** The "could not be delivered" alert for this entry went out. */
  alerted: boolean;
  /** Moved to `dead:`; only the `msg:` delete is still to do. */
  buried: boolean;
}

export interface SweepResult {
  tried: number;
  sent: number;
  failed: number;
  /** Keys the listing returned: 0 means an empty outbox (no second list). */
  listed: number;
  /** Messages moved to `dead:` this run (they have not been alerted yet). */
  buried: number;
  /** Good sends whose entry could not be deleted. */
  deleteFailed: number;
  /** KV calls that failed and were skipped. */
  kvErrors: number;
}

export type Settled = "deleted" | "marked" | "stuck";

type Send = (message: Message, id: string) => Promise<SendResult>;

/** The time the visitor wrote, read from a `msg:` or `dead:` key. */
export function createdAt(id: string): number {
  const start = id.indexOf(":") + 1;
  return Number(id.slice(start, start + 15));
}

/** The `dead:` key of a `msg:` key. */
export function deadKey(id: string): string {
  return DEAD_PREFIX + id.slice(PREFIX.length);
}

/** The wait after try `attempts`: 10 min x 2^(attempts-1), at most 12 hours. */
export function backoffMs(attempts: number): number {
  return Math.min(CLAIM_MS * 2 ** (attempts - 1), BACKOFF_MAX_MS);
}

export async function enqueue(kv: KvLike, message: Message, now: number): Promise<string> {
  const id = `${PREFIX}${String(now).padStart(15, "0")}-${crypto.randomUUID()}`;
  await write(kv, id, fresh(message));
  return id;
}

/**
 * Takes the message for sending and counts the try. Null when it is gone
 * (sent or expired), unreadable, already sent, dead, or not yet due.
 */
export async function claim(kv: KvLike, id: string, now: number): Promise<Message | null> {
  const entry = await read(kv, id);
  if (entry === null || !tryable(entry, now)) return null;
  await write(kv, id, { ...entry, claimedAt: now, attempts: entry.attempts + 1 });
  return entry.message;
}

/** Deletes a message after a successful send. */
export function release(kv: KvLike, id: string): Promise<void> {
  return kv.delete(id);
}

/**
 * After a good send: delete the entry; if that fails, mark it as sent so no
 * run sends it again; if that fails too, say so ("stuck": a later run may
 * send it a second time). Never throws.
 */
export async function settle(kv: KvLike, id: string, now: number): Promise<Settled> {
  let result: Settled = "stuck";
  try {
    await kv.delete(id);
    return "deleted";
  } catch {
    // The send worked; fall through and mark it.
  }
  try {
    const entry = await read(kv, id);
    if (entry === null) return "deleted";
    await write(kv, id, { ...entry, sentAt: now });
    result = "marked";
  } catch {
    // Left as stuck.
  }
  log("error", "contact.sent-delete-failed", id, { result });
  return result;
}

/** The dead entries whose "could not be delivered" alert has not gone out. */
export async function listUndelivered(kv: KvLike): Promise<string[]> {
  const { keys } = await kv.list({ prefix: DEAD_PREFIX, limit: 1000 });
  const ids: string[] = [];
  for (const { name } of keys.slice(0, DEAD_READS)) {
    const entry = await read(kv, name);
    if (entry !== null && !entry.alerted && entry.sentAt === null) ids.push(name);
  }
  return ids;
}

/** Records that the alert for these dead entries went out. Never throws. */
export async function markAlerted(kv: KvLike, ids: string[]): Promise<void> {
  for (const id of ids) {
    try {
      const entry = await read(kv, id);
      if (entry !== null) await write(kv, id, { ...entry, alerted: true });
    } catch {
      // The alert would go out again next run: better than none.
    }
  }
}

/**
 * How many messages are still being tried and how old the oldest is. The
 * `msg:` prefix holds nothing else, so the keys alone say it: no reads.
 */
export async function heldSummary(
  kv: KvLike,
  now: number,
): Promise<{ count: number; oldestId: string | null; oldestAgeMs: number }> {
  const { keys } = await kv.list({ prefix: PREFIX, limit: 1000 });
  const oldestId = keys[0]?.name ?? null;
  return {
    count: keys.length,
    oldestId,
    oldestAgeMs: oldestId === null ? 0 : now - createdAt(oldestId),
  };
}

/**
 * One cron run: at most MAX_PER_SWEEP old messages, one attempt each, the
 * oldest first. A message is deleted only after `send` says "sent"; a
 * failure (or a throw) leaves it for a later try. A KV error on one
 * message skips that message, never the run.
 */
export async function sweep(kv: KvLike, send: Send, now: number): Promise<SweepResult> {
  const result: SweepResult = {
    tried: 0,
    sent: 0,
    failed: 0,
    listed: 0,
    buried: 0,
    deleteFailed: 0,
    kvErrors: 0,
  };
  let keys: { name: string }[];
  try {
    // More than the cap are listed so messages that failed earlier and wait
    // for their next try cannot starve the ones behind them.
    ({ keys } = await kv.list({ prefix: PREFIX, limit: 1000 }));
  } catch {
    result.kvErrors += 1;
    return result;
  }
  result.listed = keys.length;
  for (const { name } of keys) {
    if (result.tried >= MAX_PER_SWEEP) break;
    if (now - createdAt(name) < MIN_AGE_MS) break;
    try {
      await visit(kv, name, send, now, result);
    } catch {
      result.kvErrors += 1;
    }
  }
  return result;
}

async function visit(
  kv: KvLike,
  id: string,
  send: Send,
  now: number,
  result: SweepResult,
): Promise<void> {
  const entry = await read(kv, id);
  if (entry === null) return;
  if (entry.buried) return void (await kv.delete(id).catch(() => undefined));
  if (entry.sentAt !== null) return clearSent(kv, id, entry, result);
  if (entry.attempts >= MAX_ATTEMPTS) return bury(kv, id, entry, result);
  if (!tryable(entry, now)) return;
  const attempts = entry.attempts + 1;
  const tried: Entry = { ...entry, claimedAt: now, attempts };
  await write(kv, id, tried);
  result.tried += 1;
  if ((await attempt(send, entry.message, id)) === "sent") {
    result.sent += 1;
    if ((await settle(kv, id, now)) !== "deleted") result.deleteFailed += 1;
    return;
  }
  result.failed += 1;
  if (attempts >= MAX_ATTEMPTS) await bury(kv, id, tried, result);
}

/** A sent entry: delete it; if the delete fails again, move it out of `msg:`. */
async function clearSent(kv: KvLike, id: string, entry: Entry, result: SweepResult): Promise<void> {
  try {
    await kv.delete(id);
  } catch {
    await bury(kv, id, entry, result);
  }
}

/**
 * Moves an entry to `dead:` (same value, same expiry), then deletes the
 * `msg:` key. If the delete fails a `buried` marker is left in its place.
 * A failed dead write throws: the entry stays live and the next run retries.
 */
async function bury(kv: KvLike, id: string, entry: Entry, result: SweepResult): Promise<void> {
  const delivered = entry.sentAt !== null;
  await write(kv, deadKey(id), { ...entry, alerted: delivered });
  if (!delivered) result.buried += 1;
  try {
    await kv.delete(id);
  } catch {
    log("error", "contact.dead-delete-failed", id);
    await write(kv, id, { ...entry, buried: true }).catch(() => undefined);
  }
}

function tryable(entry: Entry, now: number): boolean {
  if (entry.sentAt !== null || entry.buried || entry.attempts >= MAX_ATTEMPTS) return false;
  if (entry.claimedAt === null) return true;
  return now >= entry.claimedAt + Math.max(CLAIM_MS, backoffMs(entry.attempts));
}

async function attempt(send: Send, message: Message, id: string): Promise<SendResult> {
  try {
    return await send(message, id);
  } catch {
    return "failed";
  }
}

async function read(kv: KvLike, id: string): Promise<Entry | null> {
  const raw = await kv.get(id);
  return raw === null ? null : parse(raw);
}

function write(kv: KvLike, id: string, entry: Entry): Promise<void> {
  return kv.put(id, JSON.stringify(entry), { expiration: expiryOf(createdAt(id)) });
}

function expiryOf(created: number): number {
  return Math.floor(created / 1000) + TTL_SECONDS;
}

function fresh(message: Message): Entry {
  return { message, claimedAt: null, attempts: 0, sentAt: null, alerted: false, buried: false };
}

function parse(raw: string): Entry | null {
  try {
    const value: unknown = JSON.parse(raw);
    if (typeof value !== "object" || value === null || !("message" in value)) return null;
    const v = value as Partial<Entry> & { message: Message };
    return {
      message: v.message,
      claimedAt: typeof v.claimedAt === "number" ? v.claimedAt : null,
      attempts: typeof v.attempts === "number" ? v.attempts : 0,
      sentAt: typeof v.sentAt === "number" ? v.sentAt : null,
      alerted: v.alerted === true,
      buried: v.buried === true,
    };
  } catch {
    return null;
  }
}
