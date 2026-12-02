import { createHash } from "node:crypto";
import type { Db } from "../db/db";
import type { HandlerDeps } from "../deps";
import type { Enter } from "./context";
import { ApiError } from "./errors";

/**
 * Throttling for the public sign-in endpoints (signup, login,
 * accept-invite). The counters live in the database
 * (`throttle_counters`, migration 2016), so a restart, or a second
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
  /** Sign-in code sends per address per hour (any account). */
  codeSendPerIpPerHour: number;
  /** Sign-in code sends per (account text, address) per hour. */
  codeSendPerPairPerHour: number;
  /**
   * Sign-in code sends per account per hour, from any address. Counted
   * and alerted on only: it never stops a send, because a limit that
   * any stranger can reach would let them lock a real user out.
   */
  codeSendAlertPerAccountPerHour: number;
  /** Sign-in code checks per address per hour (right or wrong). */
  codeCheckPerIpPerHour: number;
  /**
   * Wrong sign-in codes for one person per hour, across every challenge
   * of theirs. At the limit the person gets no new challenge for the rest
   * of the hour, and a security alert is logged. See `codeHeld`.
   */
  codeWrongPerPersonPerHour: number;
  /** Attempts per (account, address) before a delay starts. */
  freeAttempts: number;
  /** First delay; doubles with each further attempt, up to the cap. */
  baseDelayMs: number;
  maxDelayMs: number;
  /** Failed sign-ins on one account in an hour that raise an alert. */
  accountAlertFailures: number;
  /** Most rows kept per kind of counter (see `room`). */
  maxKeys: number;
}

/** Security policy (not statutory). */
export const PRODUCTION_AUTH_LIMITS: AuthLimits = {
  perIpPerMinute: 30,
  perIpFailures: 40,
  signupPerIpPerHour: 10,
  codeSendPerIpPerHour: 10,
  codeSendPerPairPerHour: 3,
  codeSendAlertPerAccountPerHour: 5,
  codeCheckPerIpPerHour: 30,
  codeWrongPerPersonPerHour: 15,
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

/** The row; `forUpdate` locks it so concurrent callers count in turn. */
async function lock(tx: Db, kind: string, key: string, forUpdate = true)
  : Promise<Slot | undefined> {
  const [r] = await tx.query<Row>(
    `SELECT start_ms, span_ms, n, max_n, until_ms FROM throttle_counters
     WHERE kind = $1 AND key = $2${forUpdate ? " FOR UPDATE" : ""}`,
    [kind, key]);
  return r === undefined ? undefined : slotOf(r);
}

const values = (kind: string, key: string, s: Slot) => [kind, key,
  s.start, s.span, s.n, String(s.max), s.until];

/** True when this call created the row (it holds the lock on it). */
async function insertNew(tx: Db, kind: string, key: string, s: Slot)
  : Promise<boolean> {
  const rows = await tx.query(
    `INSERT INTO throttle_counters (kind, key, start_ms, span_ms, n,
       max_n, until_ms) VALUES ($1, $2, $3, $4, $5, $6, $7)
     ON CONFLICT (kind, key) DO NOTHING RETURNING kind`,
    values(kind, key, s));
  return rows.length === 1;
}

const reset = (tx: Db, kind: string, key: string, s: Slot) => tx.query(
  `UPDATE throttle_counters SET start_ms = $3, span_ms = $4, n = $5,
     max_n = $6, until_ms = $7 WHERE kind = $1 AND key = $2`,
  values(kind, key, s));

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

/**
 * The row for a key, locked and ready to count: a live row; an
 * expired one reset to `fresh`; or a new one (room made first). Null
 * when a new row has no room. A new row is inserted with DO NOTHING,
 * so callers racing to create it cannot reset each other's count: the
 * loser waits for the winner's commit, then counts on top of it.
 */
async function claim(tx: Db, kind: string, key: string, fresh: Slot,
  expired: (s: Slot) => boolean, makeRoom: () => Promise<boolean>)
  : Promise<Slot | null> {
  for (let tries = 0; tries < 3; tries++) {
    const s = await lock(tx, kind, key);
    if (s !== undefined) {
      if (!expired(s)) return s;
      await reset(tx, kind, key, fresh);
      return fresh;
    }
    if (!await makeRoom()) return null;
    if (await insertNew(tx, kind, key, fresh)) return fresh;
  }
  return null;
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
  const w = await claim(tx, "coarse", id,
    { start: now, span, n: 0, max, until: 0 },
    (s) => now - s.start >= span,
    () => room(tx, "coarse", now, limitsOf(deps).maxKeys, false));
  if (w === null) return Math.ceil(span / 1000);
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
  if (!count) {
    const w = await lock(tx, kind, key, false);
    if (w === undefined || now - w.start >= span || w.n < max) return null;
    return waitOf(w, now);
  }
  const w = await claim(tx, kind, key,
    { start: now, span, n: 0, max, until: 0 },
    (s) => now - s.start >= span,
    () => room(tx, kind, now, limitsOf(deps).maxKeys, true));
  if (w === null) {
    return overflow(tx, deps, `w${span}:${max}`, ip, now, span,
      max * COARSE);
  }
  if (w.n >= max) return waitOf(w, now);
  await bump(tx, kind, key, w.n + 1);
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

/**
 * "sso-start" has its own counter, so a person who starts an SSO
 * sign-in is not counted twice against the password sign-in count.
 * "reset" (password reset requests) is also capped per hour, with the
 * signup number.
 */
export type Gate = "auth" | "signup" | "sso-start" | "reset" |
  "pro-link";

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
      now, HOUR, l.signupPerIpPerHour) : null)
    ?? (gate === "reset" ? await windowHit(tx, deps, "ip-signup", ip,
      `reset:${ip}`, now, HOUR, l.signupPerIpPerHour) : null));
  if (over !== null) {
    deps.log({ event: "auth.ip-throttled", gate, ip });
    refuse(over);
  }
}

/**
 * A sign-in code send, counted before any lookup, so the answer never
 * depends on whether the account exists. Two 429 counts, each refusing
 * only the caller who went over:
 * - per address (any account);
 * - per (account text, address): one caller cannot spam one account.
 * A stranger from another address is not held by either count.
 */
export async function gateCodeSend(enter: Enter, deps: HandlerDeps,
  ip: string, account: string): Promise<void> {
  const now = deps.now().getTime();
  const l = limitsOf(deps);
  const over = await own(enter, async (tx) =>
    await windowHit(tx, deps, "code-send-ip", ip, ip, now, HOUR,
      l.codeSendPerIpPerHour)
    ?? await windowHit(tx, deps, "code-send-pair", ip,
      `${digest(account)}|${ip}`, now, HOUR, l.codeSendPerPairPerHour));
  if (over !== null) {
    deps.log({ event: "auth.code-throttled", kind: "send", ip });
    refuse(over);
  }
}

/**
 * Counts a sign-in code send for one account (under the person's id, so
 * id and email share one count) and logs an alert once it is over the
 * alert level. It never stops a send: a cap that any caller can reach
 * would let a stranger lock a real user out of their codes.
 */
export async function alertUserSend(enter: Enter, deps: HandlerDeps,
  userId: string): Promise<void> {
  const now = deps.now().getTime();
  const over = await own(enter, (tx) => windowHit(tx, deps,
    "code-send-user", "user", userId, now, HOUR,
    limitsOf(deps).codeSendAlertPerAccountPerHour, true));
  if (over !== null) deps.log({ event: "auth.code-send-alert", scope: "user" });
}

/**
 * A sign-in code check, counted per address on every check, right or
 * wrong, so one address cannot try codes across many challenges. The
 * per-code limit (five wrong, then locked) is in security/otp.ts.
 */
export async function gateCodeCheck(enter: Enter, deps: HandlerDeps,
  ip: string): Promise<void> {
  const now = deps.now().getTime();
  const over = await own(enter, (tx) => windowHit(tx, deps,
    "code-check-ip", ip, ip, now, HOUR,
    limitsOf(deps).codeCheckPerIpPerHour));
  if (over !== null) {
    deps.log({ event: "auth.code-throttled", kind: "check", ip });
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
    const p = await claim(tx, "pair", key,
      { start: now, span: FAIL_WINDOW, n: 0, max: l.freeAttempts,
        until: 0 },
      (s) => now - s.start > FAIL_WINDOW && s.until <= now,
      () => room(tx, "pair", now, l.maxKeys, true));
    if (p === null) {
      // No room: the pair is not tracked, and every untracked pair
      // shares one bucket (fail closed once that is used up).
      return await overflow(tx, deps, "pair", ip, now, FAIL_WINDOW,
        l.freeAttempts * COARSE) !== null;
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
    // The alert is best effort: with no room it is skipped.
    const w = await claim(tx, "acct", userId,
      { start: now, span: HOUR, n: 0, max: Number.MAX_SAFE_INTEGER,
        until: 0 },
      (s) => now - s.start >= HOUR,
      () => room(tx, "acct", now, l.maxKeys, true));
    if (w === null) return 0;
    await bump(tx, "acct", userId, w.n + 1);
    return w.n + 1;
  });
  if (n === l.accountAlertFailures) {
    deps.log({ requestId, event: "auth.account-under-attack", userId,
      failures: n });
  }
}

/**
 * Counts one wrong sign-in code against a person, whichever challenge it
 * was for. The per-code limit (five wrong, then locked) stops guessing at
 * one challenge; this one stops it across challenges, which the 30-second
 * resend wait would otherwise allow. The alert is logged once, when the
 * count reaches the limit. Runs in the caller's transaction, so the count
 * commits with the wrong answer.
 */
export async function wrongCodeCounted(tx: Db, deps: HandlerDeps,
  userId: string): Promise<void> {
  const now = deps.now().getTime();
  const l = limitsOf(deps);
  const max = l.codeWrongPerPersonPerHour;
  const w = await claim(tx, "code-wrong", userId,
    { start: now, span: HOUR, n: 0, max, until: 0 },
    (s) => now - s.start >= HOUR,
    () => room(tx, "code-wrong", now, l.maxKeys, true));
  if (w === null) return;
  await bump(tx, "code-wrong", userId, w.n + 1);
  if (w.n + 1 === max) {
    deps.log({ event: "auth.account-under-attack", scope: "sign-in-code",
      userId, failures: max });
  }
}

/**
 * True while a person has used up their wrong-code count this hour: no
 * new sign-in challenge is issued to them. This disables the code method
 * for that person only. Passwords, SSO and the other sign-in methods are
 * not affected, so a stranger who exhausts the count cannot lock the
 * person out of signing in. (The cost: a stranger who can trigger a
 * challenge for someone can switch off that person's code method for an
 * hour. That is accepted; the alternative lets a stranger lock them out.)
 */
export async function codeHeld(tx: Db, deps: HandlerDeps,
  userId: string): Promise<boolean> {
  const now = deps.now().getTime();
  const w = await lock(tx, "code-wrong", userId, false);
  return w !== undefined && now - w.start < HOUR &&
    w.n >= limitsOf(deps).codeWrongPerPersonPerHour;
}

/**
 * Whether this refusal of the sign-in network list may write an audit row.
 * One row per (user, address) per hour: the first refusal in the window is
 * audited, and the rest are only counted, so an outsider cannot add rows
 * without limit. Null address (unreadable) shares one key per user. Runs
 * in the request's transaction, so the count commits with the refusal.
 */
export async function refusalAudited(tx: Db, deps: HandlerDeps,
  userId: string, address: string | null): Promise<boolean> {
  return refusalAuditedFor(tx, deps, "ip-refuse",
    `${userId}|${address ?? "none"}`);
}

/**
 * The same one-row-per-hour rule for any refusal family. `kind` names the
 * counter family (at most 20 characters) and `parts` is what one hour's
 * row is keyed on; it is digested, so no id is stored in clear. Support
 * refusals key on (account, seat, route) (support finding 2).
 */
export async function refusalAuditedFor(tx: Db, deps: HandlerDeps,
  kind: RefusalKind, parts: string): Promise<boolean> {
  const now = deps.now().getTime();
  const l = limitsOf(deps);
  const key = digest(parts);
  const w = await claim(tx, kind, key,
    { start: now, span: HOUR, n: 0, max: 1, until: 0 },
    (s) => now - s.start >= HOUR,
    () => room(tx, kind, now, l.maxKeys, true));
  // No room for a new key: fail closed, so the refusal is audited rather
  // than silently dropped. The request limit still bounds how often that
  // can happen for one caller.
  if (w === null) return true;
  await bump(tx, kind, key, w.n + 1);
  return w.n === 0;
}

/** The counter families of refusal audits (each at most 20 characters). */
export type RefusalKind = "ip-refuse" | "support-refuse";
