/**
 * A small outbox in Cloudflare KV. The Pages Function writes each valid
 * message here before it answers, so a request is never lost while the
 * e-mail is on its way; the sender's cron sweeps what is still there.
 *
 * Key: `msg:<created ms, 15 digits>-<uuid>`. Keys list in time order, so a
 * sweep reads the oldest first and stops at the first one that is too new.
 * Value: JSON `{ message, claimedAt }`. The expiry is absolute and is kept
 * when a claim rewrites the value, so a message never outlives 7 days.
 *
 * Sending twice is avoided by a claim: whoever is about to send writes
 * `claimedAt` first, and nobody else sends while the claim is fresh. KV is
 * not atomic, so this narrows the window rather than closing it; the
 * 2-minute minimum age (the Function finishes in seconds) is what keeps
 * the two senders apart in practice.
 */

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

const PREFIX = "msg:";

/** The stored message; the outbox does not look inside it. */
export type Message = { name: string } & Record<string, unknown>;

export type SendResult = "sent" | "failed";

interface Entry {
  message: Message;
  claimedAt: number | null;
}

export interface SweepResult {
  tried: number;
  sent: number;
  failed: number;
}

export async function enqueue(kv: KvLike, message: Message, now: number): Promise<string> {
  const id = `${PREFIX}${String(now).padStart(15, "0")}-${crypto.randomUUID()}`;
  const entry: Entry = { message, claimedAt: null };
  await kv.put(id, JSON.stringify(entry), { expiration: expiryOf(now) });
  return id;
}

/**
 * Takes the message for sending. Null when it is gone (already sent or
 * expired), unreadable, or claimed by someone else a moment ago.
 */
export async function claim(kv: KvLike, id: string, now: number): Promise<Message | null> {
  const raw = await kv.get(id);
  if (raw === null) return null;
  const entry = parse(raw);
  if (entry === null) return null;
  if (entry.claimedAt !== null && now - entry.claimedAt < CLAIM_MS) return null;
  const marked: Entry = { message: entry.message, claimedAt: now };
  await kv.put(id, JSON.stringify(marked), { expiration: expiryOf(createdAtOf(id)) });
  return entry.message;
}

/** Deletes a message after a successful send. */
export function release(kv: KvLike, id: string): Promise<void> {
  return kv.delete(id);
}

/**
 * One cron run: at most MAX_PER_SWEEP old messages, one attempt each, the
 * oldest first. A message is deleted only after `send` says "sent"; a
 * failure (or a throw) leaves it for a later run.
 */
export async function sweep(
  kv: KvLike,
  send: (message: Message, id: string) => Promise<SendResult>,
  now: number,
): Promise<SweepResult> {
  const result: SweepResult = { tried: 0, sent: 0, failed: 0 };
  // More than the cap are listed so messages that failed earlier and sit
  // under a claim cannot starve the ones behind them.
  const { keys } = await kv.list({ prefix: PREFIX, limit: 1000 });
  for (const { name } of keys) {
    if (result.tried >= MAX_PER_SWEEP) break;
    if (now - createdAtOf(name) < MIN_AGE_MS) break;
    const message = await claim(kv, name, now);
    if (message === null) continue;
    result.tried += 1;
    if ((await attempt(send, message, name)) === "sent") {
      await release(kv, name);
      result.sent += 1;
    } else {
      result.failed += 1;
    }
  }
  return result;
}

async function attempt(
  send: (message: Message, id: string) => Promise<SendResult>,
  message: Message,
  id: string,
): Promise<SendResult> {
  try {
    return await send(message, id);
  } catch {
    return "failed";
  }
}

function createdAtOf(id: string): number {
  return Number(id.slice(PREFIX.length, PREFIX.length + 15));
}

function expiryOf(createdAt: number): number {
  return Math.floor(createdAt / 1000) + TTL_SECONDS;
}

function parse(raw: string): Entry | null {
  try {
    const value: unknown = JSON.parse(raw);
    if (typeof value !== "object" || value === null || !("message" in value)) return null;
    const { message, claimedAt } = value as { message: Message; claimedAt?: number | null };
    return { message, claimedAt: typeof claimedAt === "number" ? claimedAt : null };
  } catch {
    return null;
  }
}
