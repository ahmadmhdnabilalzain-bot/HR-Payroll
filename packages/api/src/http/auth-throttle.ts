import { createHash } from "node:crypto";
import type { Db } from "../db/db";
import type { HandlerDeps } from "../deps";
import type { Enter } from "./context";
import { ApiError } from "./errors";

/**
 * Throttling for the public sign-in endpoints (signup, login,
 * accept-invite). The counters live in the database
 * (`throttle_counters`, migration 2015), so a restart, or a second
 * API instance, sees the same counts. Each step runs in its own short
 * transaction and commits whatever the request does next, so a
 * refused or failed request still counts. The wrong-code delay is
 * kept per account in `users` (auth/login.ts, `totpAttempt`).
 *
 * Two rules matter more than the numbers:
 * - A stranger must not be able to lock the real user out. Wrong
 *   guesses are counted per (account, address): the guesser's own
 *   address is slowed down, a sign-in from anywhere else is not.
 * - The answer never says whether an account exists. The (account,
 *   address) counter keys on the submitted text, so it behaves the
 *   same for an email that has no account.
 *
 * Every time comes from `deps.now()`, never from the database clock.
 */
export interface AuthLimits {
  /** Sign-in style requests per address per minute (any account). */
  perIpPerMinute: number;
  /** Failed sign-ins per address per 15 minutes (any account). */
  perIpFailures: number;
  /** Signups per address per hour. */
  signupPerIpPerHour: number;
  /** Attempts per (account, address) before a delay starts. */
  freeAttempts: number;
  /** First delay; doubles with each further attempt, up to the cap. */
  baseDelayMs: number;
  maxDelayMs: number;
  /** Failed sign-ins on one account in an hour that raise an alert. */
  accountAlertFailures: number;
  /** Most rows kept per kind of counter (see `put`). */
  maxKeys: number;
}

/** Security policy (not statutory). */
export const PRODUCTION_AUTH_LIMITS: AuthLimits = {
  perIpPerMinute: 30,
  perIpFailures: 40,
  signupPerIpPerHour: 10,
  freeAttempts: 5,
  baseDelayMs: 60_000,
  maxDelayMs: 15 * 60_000,
  accountAlertFailures: 20,
  maxKeys: 100_000,
};

const MINUTE = 60_000;
const FAIL_WINDOW = 15 * MINUTE;
const HOUR = 60 * MINUTE;
/** A shared bucket takes this many times a single key's limit. */
const COARSE = 50;

/** One row of `throttle_counters` (a window, or a pair's delay). */
interface Row {
  start_ms: bigint;
  span_ms: bigint;
  n: number;
  max_n: bigint;
  until_ms: bigint;
}

interface Slot { start: number; span: number; n: number; max: number;
  until: number }

const slotOf = (r: Row): Slot => ({ start: Number(r.start_ms),
  span: Number(r.span_ms), n: r.n, max: Number(r.max_n),
  until: Number(r.until_ms) });

/** The row, locked, so concurrent callers count one by one. */
async function lock(tx: Db, kind: string, key: string)
  : Promise<Slot | undefined> {
  const [r] = await tx.query<Row>(
    `SELECT start_ms, span_ms, n, max_n, until_ms FROM throttle_counters
     WHERE kind = $1 AND key = $2 FOR UPDATE`, [kind, key]);
  return r === undefined ? undefined : slotOf(r);
}

/** Writes the slot (a new row, or a reset of an expired one). */
async function save(tx: Db, kind: string, key: string, s: Slot)
  : Promise<void> {
  await tx.query(
    `INSERT INTO throttle_counters (kind, key, start_ms, span_ms, n,
       max_n, until_ms) VALUES ($1, $2, $3, $4, $5, $6, $7)
     ON CONFLICT (kind, key) DO UPDATE SET start_ms = $3, span_ms = $4,
       n = $5, max_n = $6, until_ms = $7`,
    [kind, key, s.start, s.span, s.n, String(s.max), s.until]);
}

const bump = (tx: Db, kind: string, key: string, n: number,
  until?: number, last?: number) => tx.query(
  `UPDATE throttle_counters SET n = $3,
     until_ms = coalesce($4::bigint, until_ms),
     start_ms = coalesce($5::bigint, start_ms)
   WHERE kind = $1 AND key = $2`, [kind, key, n, until ?? null,
    last ?? null]);

/**
 * Room for one new row of a kind: below `max` rows, or after expired
 * rows (and, when `evict`, the oldest row that is not hot) are
 * removed. Hot rows are never evicted: a flood of new keys cannot
 * reset anyone's count. False when there is still no room.
 */
async function room(tx: Db, kind: string, now: number, max: number,
  evict: boolean): Promise<boolean> {
  const [r] = await tx.query<{ ok: boolean }>(
    "SELECT throttle_make_room($1, $2, $3, $4) AS ok",
    [kind, now, max, evict]);
  return r?.ok === true;
}

/** A short, one-way key: the submitted email is never kept as text. */
const digest = (text: string) => createHash("sha256")
  .update(text.normalize("NFKC").trim().toLowerCase()).digest("base64url")
  .slice(0, 22);

const limitsOf = (deps: HandlerDeps): AuthLimits =>
  deps.authLimits ?? PRODUCTION_AUTH_LIMITS;

const waitOf = (s: Slot, now: number) =>
  Math.max(1, Math.ceil((s.start + s.span - now) / 1000));

/** The overflow share: an IPv4 /24 (an IPv6 key is already a /64). */
const prefixOf = (ip: string) => /^\d+\.\d+\.\d+\.\d+$/.test(ip)
  ? ip.split(".").slice(0, 3).join(".") + ".0/24" : ip;

/**
 * The overflow bucket for callers a full table has no room for. One
 * bucket per network prefix and kind, so a flood from one prefix uses
 * up only that prefix's share, never another prefix's. The bucket
 * rows are bounded too: past the bound, expired buckets go, and a new
 * prefix with no room is refused.
 */
async function overflow(tx: Db, deps: HandlerDeps, kind: string,
  ip: string, now: number, span: number, max: number)
  : Promise<number | null> {
  const id = `${kind}|${prefixOf(ip)}`;
  let w = await lock(tx, "coarse", id);
  if (w === undefined || now - w.start >= span) {
    if (w === undefined && !await room(tx, "coarse", now,
      limitsOf(deps).maxKeys, false)) return Math.ceil(span / 1000);
    w = { start: now, span, n: 0, max, until: 0 };
    await save(tx, "coarse", id, w);
  }
  if (w.n >= w.max) return waitOf(w, now);
  await bump(tx, "coarse", id, w.n + 1);
  return null;
}

/**
 * Counts into a fixed window (the window's own span, its own limit);
 * seconds to wait when over, else null. `count` false only looks.
 */
async function windowHit(tx: Db, deps: HandlerDeps, kind: string,
  ip: string, key: string, now: number, span: number, max: number,
  count = true): Promise<number | null> {
  let w = await lock(tx, kind, key);
  if (w === undefined || now - w.start >= span) {
    if (!count) return null;
    if (w === undefined && !await room(tx, kind, now,
      limitsOf(deps).maxKeys, true)) {
      return overflow(tx, deps, `w${span}:${max}`, ip, now, span,
        max * COARSE);
    }
    w = { start: now, span, n: 0, max, until: 0 };
    await save(tx, kind, key, w);
  }
  if (w.n >= max) return waitOf(w, now);
  if (count) await bump(tx, kind, key, w.n + 1);
  return null;
}

function refuse(wait: number): never {
  const e = new ApiError("RATE_LIMITED");
  e.retryAfterSeconds = wait;
  throw e;
}

/** One short transaction, outside any tenant, committed on return. */
const own = <T>(enter: Enter, fn: (tx: Db) => Promise<T>) =>
  enter({ companyId: null, userId: null }, fn);

export type Gate = "auth" | "signup";

/**
 * The cheap check that runs before any password hash. Counts the
 * request; over a limit, 429 RATE_LIMITED with Retry-After. The 15
 * minute failure count is checked here and filled by `ipFailed`.
 */
export async function gateIp(enter: Enter, deps: HandlerDeps, ip: string,
  gate: Gate): Promise<void> {
  const now = deps.now().getTime();
  const l = limitsOf(deps);
  const over = await own(enter, async (tx) =>
    await windowHit(tx, deps, "ip-rate", ip, `${gate}:${ip}`, now, MINUTE,
      l.perIpPerMinute)
    ?? await windowHit(tx, deps, "ip-fail", ip, ip, now, FAIL_WINDOW,
      l.perIpFailures, false)
    ?? (gate === "signup" ? await windowHit(tx, deps, "ip-signup", ip, ip,
      now, HOUR, l.signupPerIpPerHour) : null));
  if (over !== null) {
    deps.log({ event: "auth.ip-throttled", gate, ip });
    refuse(over);
  }
}

/** One failed sign-in from this address (any account). */
export async function ipFailed(enter: Enter, deps: HandlerDeps,
  ip: string): Promise<void> {
  const now = deps.now().getTime();
  const max = limitsOf(deps).perIpFailures;
  await own(enter, async (tx) => {
    const w = await lock(tx, "ip-fail", ip);
    if (w !== undefined && now - w.start < FAIL_WINDOW) {
      await bump(tx, "ip-fail", ip, w.n + 1);
      return;
    }
    await windowHit(tx, deps, "ip-fail", ip, ip, now, FAIL_WINDOW, max);
  });
}

const delayOf = (l: AuthLimits, count: number) =>
  Math.min(l.maxDelayMs, l.baseDelayMs *
    2 ** Math.min(count - l.freeAttempts, 30));

/**
 * Counts one sign-in attempt on (account text, address) before the
 * password is looked at, so a burst of parallel guesses is bounded.
 * True when the pair is in a delay: the caller answers exactly as it
 * does for a wrong password. The counter resets on a success
 * (`pairCleared`) or after 15 quiet minutes. When the table is full
 * of pairs that are all in a delay, a new pair is not tracked (the
 * address limit still applies to it).
 */
export function pairHeld(enter: Enter, deps: HandlerDeps, email: string,
  ip: string): Promise<boolean> {
  const l = limitsOf(deps);
  const now = deps.now().getTime();
  const key = `${digest(email)}|${ip}`;
  return own(enter, async (tx) => {
    let p = await lock(tx, "pair", key);
    if (p === undefined || (now - p.start > FAIL_WINDOW &&
      p.until <= now)) {
      if (p === undefined && !await room(tx, "pair", now, l.maxKeys,
        true)) {
        // No room: the pair is not tracked, and every untracked pair
        // shares one bucket (fail closed once that is used up).
        return await overflow(tx, deps, "pair", ip, now, FAIL_WINDOW,
          l.freeAttempts * COARSE) !== null;
      }
      p = { start: now, span: FAIL_WINDOW, n: 0, max: l.freeAttempts,
        until: 0 };
      await save(tx, "pair", key, p);
    }
    if (p.until > now) return true;
    const n = p.n + 1;
    await bump(tx, "pair", key, n, n >= l.freeAttempts
      ? now + delayOf(l, n) : p.until, now);
    return false;
  });
}

/** The right password: forget the guesses from this address. */
export async function pairCleared(enter: Enter, email: string,
  ip: string): Promise<void> {
  await own(enter, (tx) => tx.query("SELECT throttle_forget($1, $2)",
    ["pair", `${digest(email)}|${ip}`]));
}

/**
 * One failed sign-in on a known account, from any address. Past the
 * limit in an hour a security event is logged once per hour; nothing
 * is locked (a lock would let a stranger do the locking).
 */
export async function accountFailed(enter: Enter, deps: HandlerDeps,
  userId: string, requestId: string): Promise<void> {
  const now = deps.now().getTime();
  const l = limitsOf(deps);
  const n = await own(enter, async (tx) => {
    let w = await lock(tx, "acct", userId);
    if (w === undefined || now - w.start >= HOUR) {
      // The alert is best effort: with no room it is skipped.
      if (w === undefined && !await room(tx, "acct", now, l.maxKeys,
        true)) return 0;
      w = { start: now, span: HOUR, n: 0, max: Number.MAX_SAFE_INTEGER,
        until: 0 };
      await save(tx, "acct", userId, w);
    }
    await bump(tx, "acct", userId, w.n + 1);
    return w.n + 1;
  });
  if (n === l.accountAlertFailures) {
    deps.log({ requestId, event: "auth.account-under-attack", userId,
      failures: n });
  }
}
