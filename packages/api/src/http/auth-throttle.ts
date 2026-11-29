import { createHash } from "node:crypto";
import type { HandlerDeps } from "../deps";
import { ApiError } from "./errors";

/**
 * Throttling for the public sign-in endpoints (signup, login,
 * accept-invite). Counters live in this process's memory, per app,
 * keyed by its keyring object: a restart, or a second process, starts
 * afresh (a shared store is later work; the limits below are the
 * floor, not a promise).
 *
 * Two rules matter more than the numbers:
 * - A stranger must not be able to lock the real user out. Wrong
 *   guesses are counted per (account, address): the guesser's own
 *   address is slowed down, a sign-in from anywhere else is not.
 * - The answer never says whether an account exists. The (account,
 *   address) counter keys on the submitted text, so it behaves the
 *   same for an email that has no account.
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
  /** Most keys held in memory per table; a full table refuses new ones. */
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
/**
 * Bounds memory under a flood of distinct keys. A live entry is never
 * evicted to make room (that would hand an attacker a way to reset
 * their own count): when the table is full of live entries a new key
 * is refused with 429, until entries expire.
 */
const MAX_KEYS = 100_000;

interface Window { start: number; n: number }
interface Pair { count: number; until: number; last: number }

class State {
  max = PRODUCTION_AUTH_LIMITS.maxKeys;
  readonly windows = new Map<string, Window>();
  readonly pairs = new Map<string, Pair>();
}

const states = new WeakMap<object, State>();

function stateOf(deps: HandlerDeps): State {
  let s = states.get(deps.keyring);
  if (s === undefined) {
    s = new State();
    states.set(deps.keyring, s);
  }
  s.max = limitsOf(deps).maxKeys;
  return s;
}

const limitsOf = (deps: HandlerDeps): AuthLimits =>
  deps.authLimits ?? PRODUCTION_AUTH_LIMITS;

/** A short, one-way key: the submitted email is never kept as text. */
const digest = (text: string) => createHash("sha256")
  .update(text.normalize("NFKC").trim().toLowerCase()).digest("base64url")
  .slice(0, 22);

/** Drops expired entries; true when there is room for a new key. */
function room<V>(m: Map<string, V>, max: number,
  expired: (v: V) => boolean): boolean {
  if (m.size < max) return true;
  for (const [k, v] of m) if (expired(v)) m.delete(k);
  return m.size < max;
}

/** Counts into a fixed window; seconds to wait when over `max`. */
function windowHit(s: State, key: string, now: number, span: number,
  max: number, count = true): number | null {
  const w = s.windows.get(key);
  if (w === undefined || now - w.start >= span) {
    if (!count) return null;
    if (w === undefined && !room(s.windows, s.max,
      (x) => now - x.start >= HOUR)) return 60;
    s.windows.set(key, { start: now, n: 1 });
    return null;
  }
  if (w.n >= max) return Math.max(1, Math.ceil((w.start + span - now) /
    1000));
  if (count) w.n++;
  return null;
}

function refuse(wait: number): never {
  const e = new ApiError("RATE_LIMITED");
  e.retryAfterSeconds = wait;
  throw e;
}

export type Gate = "auth" | "signup";

/**
 * The cheap check that runs before any password hash. Counts the
 * request; over a limit, 429 RATE_LIMITED with Retry-After. The 15
 * minute failure count is checked here and filled by `ipFailed`.
 */
export function gateIp(deps: HandlerDeps, ip: string, gate: Gate): void {
  const s = stateOf(deps);
  const now = deps.now().getTime();
  const l = limitsOf(deps);
  const over = windowHit(s, `ip:${gate}:${ip}`, now, MINUTE,
    l.perIpPerMinute) ?? windowHit(s, `ipf:${ip}`, now, FAIL_WINDOW,
    l.perIpFailures, false) ?? (gate === "signup"
    ? windowHit(s, `ips:${ip}`, now, HOUR, l.signupPerIpPerHour) : null);
  if (over !== null) {
    deps.log({ event: "auth.ip-throttled", gate, ip });
    refuse(over);
  }
}

/** One failed sign-in from this address (any account). */
export function ipFailed(deps: HandlerDeps, ip: string): void {
  const s = stateOf(deps);
  const now = deps.now().getTime();
  windowHit(s, `ipf:${ip}`, now, FAIL_WINDOW, Number.MAX_SAFE_INTEGER);
}

const delayOf = (l: AuthLimits, count: number) =>
  Math.min(l.maxDelayMs, l.baseDelayMs * 2 ** (count - l.freeAttempts));

/**
 * Counts one sign-in attempt on (account text, address) before the
 * password is looked at, so a burst of parallel guesses is bounded.
 * True when the pair is in a delay: the caller answers exactly as it
 * does for a wrong password. The counter resets on a success
 * (`pairCleared`) or after 15 quiet minutes.
 */
export function pairHeld(deps: HandlerDeps, email: string, ip: string)
  : boolean {
  const s = stateOf(deps);
  const l = limitsOf(deps);
  const now = deps.now().getTime();
  const idle = (p: Pair) => now - p.last > FAIL_WINDOW && p.until <= now;
  const key = `${digest(email)}|${ip}`;
  let p = s.pairs.get(key);
  if (p === undefined || idle(p)) {
    // Only an idle entry is ever dropped; a full table refuses.
    if (p === undefined && !room(s.pairs, l.maxKeys, idle)) refuse(60);
    p = { count: 0, until: 0, last: now };
    s.pairs.set(key, p);
  }
  if (p.until > now) return true;
  p.count++;
  p.last = now;
  if (p.count >= l.freeAttempts) p.until = now + delayOf(l, p.count);
  return false;
}

/** The right password: forget the guesses from this address. */
export function pairCleared(deps: HandlerDeps, email: string, ip: string)
  : void {
  stateOf(deps).pairs.delete(`${digest(email)}|${ip}`);
}

/**
 * One failed sign-in on a known account, from any address. Past the
 * limit in an hour a security event is logged once per hour; nothing
 * is locked (a lock would let a stranger do the locking).
 */
export function accountFailed(deps: HandlerDeps, userId: string,
  requestId: string): void {
  const s = stateOf(deps);
  const now = deps.now().getTime();
  const l = limitsOf(deps);
  const key = `acct:${userId}`;
  let w = s.windows.get(key);
  if (w === undefined || now - w.start >= HOUR) {
    // The alert is best effort: with no room it is skipped.
    if (w === undefined && !room(s.windows, s.max,
      (x) => now - x.start >= HOUR)) return;
    w = { start: now, n: 0 };
    s.windows.set(key, w);
  }
  w.n++;
  if (w.n === l.accountAlertFailures) {
    deps.log({ requestId, event: "auth.account-under-attack", userId,
      failures: w.n });
  }
}
