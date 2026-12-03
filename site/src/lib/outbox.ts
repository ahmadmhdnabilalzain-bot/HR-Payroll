/**
 * A small outbox in Cloudflare KV. The Pages Function writes each valid
 * message here before it answers, so a request is never lost while the
 * e-mail is on its way; the sender's cron sweeps what is still there.
 *
 * Key: `msg:<created ms, 15 digits>-<uuid>`. Keys list in time order, so a
 * sweep reads the oldest first and stops at the first one that is too new.
 * The key also carries the time the visitor wrote: a later send uses it.
 * Value: JSON `{ message, claimedAt, attempts, sentAt, alerted }`. The
 * expiry is absolute and is kept on every rewrite, so a message never
 * outlives 7 days.
 *
 * Sending twice is avoided by a claim: whoever is about to send writes
 * `claimedAt` first, and nobody else sends while the claim is fresh. KV is
 * not atomic, so this narrows the window rather than closing it; the
 * 2-minute minimum age (the Function finishes in seconds) is what keeps
 * the two senders apart in practice. After a good send whose delete fails
 * the entry is marked `sentAt`, and no run sends it again.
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
export const MAX_PER_SWEEP = 20;
/** Tries before a message is left alone (it stays held until it expires). */
export const MAX_ATTEMPTS = 10;
/** A held message older than this is "not draining". */
export const STALE_MS = 15 * 60_000;
/** How many entries a summary opens, so a big backlog stays cheap. */
const SUMMARY_READS = 25;

const PREFIX = "msg:";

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
}

export interface SweepResult {
  tried: number;
  sent: number;
  failed: number;
  /** Keys the listing returned: 0 means an empty outbox (no second list). */
  listed: number;
  /** Entries at the attempt cap whose alert has not gone out yet. */
  abandoned: string[];
  /** Good sends whose entry could not be deleted. */
  deleteFailed: number;
  /** KV calls that failed and were skipped. */
  kvErrors: number;
}

export type Settled = "deleted" | "marked" | "stuck";

type Send = (message: Message, id: string) => Promise<SendResult>;

export function createdAt(id: string): number {
  return Number(id.slice(PREFIX.length, PREFIX.length + 15));
}

export async function enqueue(kv: KvLike, message: Message, now: number): Promise<string> {
  const id = `${PREFIX}${String(now).padStart(15, "0")}-${crypto.randomUUID()}`;
  await write(kv, id, { message, claimedAt: null, attempts: 0, sentAt: null, alerted: false });
  return id;
}

/**
 * Takes the message for sending and counts the try. Null when it is gone
 * (sent or expired), unreadable, already sent, past the attempt cap, or
 * claimed by someone else a moment ago.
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

/** Records that the alert for these abandoned entries went out. Never throws. */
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
 * How many messages are held and how old the oldest one that is still being
 * tried is. Entries at the attempt cap are skipped for the age: they have
 * their own alert and must not hide a newer stuck message behind them.
 */
export async function heldSummary(
  kv: KvLike,
  now: number,
): Promise<{ count: number; oldestId: string | null; oldestAgeMs: number }> {
  const { keys } = await kv.list({ prefix: PREFIX, limit: 1000 });
  let oldestId: string | null = null;
  let abandoned = 0;
  for (const { name } of keys.slice(0, SUMMARY_READS)) {
    const entry = await read(kv, name);
    if (entry === null || entry.sentAt !== null) continue;
    if (entry.attempts >= MAX_ATTEMPTS) abandoned += 1;
    else if (oldestId === null) oldestId = name;
  }
  return {
    count: keys.length - abandoned,
    oldestId,
    oldestAgeMs: oldestId === null ? 0 : now - createdAt(oldestId),
  };
}

/**
 * One cron run: at most MAX_PER_SWEEP old messages, one attempt each, the
 * oldest first. A message is deleted only after `send` says "sent"; a
 * failure (or a throw) leaves it for a later run. A KV error on one
 * message skips that message, never the run.
 */
export async function sweep(kv: KvLike, send: Send, now: number): Promise<SweepResult> {
  const result: SweepResult = { tried: 0, sent: 0, failed: 0, listed: 0, abandoned: [], deleteFailed: 0, kvErrors: 0 };
  let keys: { name: string }[];
  try {
    // More than the cap are listed so messages that failed earlier and sit
    // under a claim cannot starve the ones behind them.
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

async function visit(kv: KvLike, id: string, send: Send, now: number, result: SweepResult): Promise<void> {
  const entry = await read(kv, id);
  if (entry === null) return;
  if (entry.sentAt !== null) {
    // Sent earlier, delete failed then: try the delete again, never the send.
    await kv.delete(id).catch(() => undefined);
    return;
  }
  if (entry.attempts >= MAX_ATTEMPTS) {
    if (!entry.alerted) result.abandoned.push(id);
    return;
  }
  if (!tryable(entry, now)) return;
  const attempts = entry.attempts + 1;
  await write(kv, id, { ...entry, claimedAt: now, attempts });
  result.tried += 1;
  if ((await attempt(send, entry.message, id)) === "sent") {
    result.sent += 1;
    if ((await settle(kv, id, now)) !== "deleted") result.deleteFailed += 1;
    return;
  }
  result.failed += 1;
  if (attempts >= MAX_ATTEMPTS && !entry.alerted) result.abandoned.push(id);
}

function tryable(entry: Entry, now: number): boolean {
  if (entry.sentAt !== null || entry.attempts >= MAX_ATTEMPTS) return false;
  return entry.claimedAt === null || now - entry.claimedAt >= CLAIM_MS;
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
    };
  } catch {
    return null;
  }
}
