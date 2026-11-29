import { createHash } from "node:crypto";
import type { HandlerDeps } from "../deps";
import { ApiError } from "./errors";

/**
 * Throttling for the public sign-in endpoints (signup, login,
 * accept-invite). Counters live in this process's memory, per app,
 * keyed by its keyring object: a restart, or a second process, starts
 * afresh. This is the documented fallback; a shared store with TTLs
 * (the database) is open work. The one counter that must hold from
 * every address, the wrong-code delay, is in the database
 * (auth/login.ts, `totpAttempt`).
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
  /** Most keys held in memory per table (see `Table`). */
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

/** A fixed window: its own span, and the limit it counts against. */
interface Window { start: number; n: number; span: number; max: number }
interface Pair { count: number; until: number; last: number;
  max: number }

/**
 * One table per kind of key, each bounded. When a table is full:
 * expired entries go first, then the oldest entry that holds no
 * count inside its window (`hot` entries, those with a count or a
 * delay, are never evicted, so a flood cannot reset anyone's count).
 * If every entry is hot, the new key falls back to a coarse shared
 * bucket (50 times one key's limit) that the checks read like any
 * other limit: a few new callers pass, a flood is refused (429, or
 * 401 for sign-in pairs), and unrelated callers recover when entries
 * expire.
 */
class Table<V> {
  readonly m = new Map<string, V>();
  constructor(private readonly expired: (v: V, now: number) => boolean,
    private readonly hot: (v: V, now: number) => boolean) {}

  get(key: string): V | undefined {
    return this.m.get(key);
  }

  put(key: string, v: V, now: number, max: number): boolean {
    if (this.m.size >= max) {
      for (const [k, x] of this.m) {
        if (this.expired(x, now)) this.m.delete(k);
      }
    }
    if (this.m.size >= max) {
      for (const [k, x] of this.m) {
        if (!this.hot(x, now)) {
          this.m.delete(k);
          break;
        }
      }
    }
    if (this.m.size >= max) return false;
    this.m.set(key, v);
    return true;
  }
}

/** Hot (never evicted): at or near its limit, inside its span. */
const windowTable = () => new Table<Window>(
  (w, now) => now - w.start >= w.span,
  (w, now) => now - w.start < w.span && w.n >= w.max - 1);

class State {
  max = PRODUCTION_AUTH_LIMITS.maxKeys;
  readonly ipRate = windowTable();
  readonly ipFail = windowTable();
  readonly ipSignup = windowTable();
  readonly acct = windowTable();
  readonly pairs = new Table<Pair>(
    (p, now) => now - p.last > FAIL_WINDOW && p.until <= now,
    (p, now) => p.until > now || (now - p.last <= FAIL_WINDOW &&
      p.count >= p.max - 1));
  readonly coarse = new Map<string, Window>();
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

/**
 * Counts into a fixed window (the window's own span, its own limit);
 * seconds to wait when over, else null. `count` false only looks.
 */
function windowHit(s: State, t: Table<Window>, ip: string, key: string,
  now: number, span: number, max: number, count = true): number | null {
  let w = t.get(key);
  if (w === undefined || now - w.start >= span) {
    if (!count) return null;
    w = { start: now, n: 0, span, max };
    if (!t.put(key, w, now, s.max)) return coarseHit(s, ip, now, span, max);
  }
  if (w.n >= max) return Math.max(1, Math.ceil((w.start + span - now) /
    1000));
  if (count) w.n++;
  return null;
}

/** The overflow share: an IPv4 /24 (an IPv6 key is already a /64). */
const prefixOf = (ip: string) => /^\d+\.\d+\.\d+\.\d+$/.test(ip)
  ? ip.split(".").slice(0, 3).join(".") + ".0/24" : ip;

/**
 * The overflow bucket for callers a full table has no room for. One
 * bucket per network prefix and kind, so a flood from one prefix uses
 * up only that prefix's share, never another prefix's. The bucket
 * map is bounded too: past the bound, expired buckets go, and a new
 * prefix with no room is refused.
 */
function overflow(s: State, kind: string, ip: string, now: number,
  span: number, max: number): number | null {
  const id = `${kind}|${prefixOf(ip)}`;
  let w = s.coarse.get(id);
  if (w === undefined || now - w.start >= span) {
    if (w === undefined && s.coarse.size >= s.max) {
      for (const [k, x] of s.coarse) {
        if (now - x.start >= x.span) s.coarse.delete(k);
      }
      if (s.coarse.size >= s.max) return Math.ceil(span / 1000);
    }
    w = { start: now, n: 0, span, max };
    s.coarse.set(id, w);
  }
  if (w.n >= w.max) return Math.max(1, Math.ceil((w.start + span - now) /
    1000));
  w.n++;
  return null;
}

const coarseHit = (s: State, ip: string, now: number, span: number,
  max: number) => overflow(s, `w${span}:${max}`, ip, now, span,
  max * COARSE);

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
  const over = windowHit(s, s.ipRate, ip, `${gate}:${ip}`, now, MINUTE,
    l.perIpPerMinute) ?? windowHit(s, s.ipFail, ip, ip, now,
    FAIL_WINDOW, l.perIpFailures, false) ?? (gate === "signup"
    ? windowHit(s, s.ipSignup, ip, ip, now, HOUR, l.signupPerIpPerHour)
    : null);
  if (over !== null) {
    deps.log({ event: "auth.ip-throttled", gate, ip });
    refuse(over);
  }
}

/** One failed sign-in from this address (any account). */
export function ipFailed(deps: HandlerDeps, ip: string): void {
  const s = stateOf(deps);
  const now = deps.now().getTime();
  const max = limitsOf(deps).perIpFailures;
  const w = s.ipFail.get(ip);
  if (w !== undefined && now - w.start < FAIL_WINDOW) {
    w.n++;
    return;
  }
  windowHit(s, s.ipFail, ip, ip, now, FAIL_WINDOW, max);
}

const delayOf = (l: AuthLimits, count: number) =>
  Math.min(l.maxDelayMs, l.baseDelayMs * 2 ** (count - l.freeAttempts));

/**
 * Counts one sign-in attempt on (account text, address) before the
 * password is looked at, so a burst of parallel guesses is bounded.
 * True when the pair is in a delay: the caller answers exactly as it
 * does for a wrong password. The counter resets on a success
 * (`pairCleared`) or after 15 quiet minutes. When the table is full
 * of pairs that are all in a delay, a new pair is not tracked (the
 * address limit still applies to it).
 */
export function pairHeld(deps: HandlerDeps, email: string, ip: string)
  : boolean {
  const s = stateOf(deps);
  const l = limitsOf(deps);
  const now = deps.now().getTime();
  const key = `${digest(email)}|${ip}`;
  let p = s.pairs.get(key);
  if (p === undefined || (now - p.last > FAIL_WINDOW && p.until <= now)) {
    const fresh: Pair = { count: 0, until: 0, last: now,
      max: l.freeAttempts };
    if (!s.pairs.put(key, fresh, now, s.max)) {
      // No room: the pair is not tracked, and every untracked pair
      // shares one bucket (fail closed once that is used up).
      return p === undefined && untrackedHeld(s, ip, now,
        l.freeAttempts * COARSE);
    }
    p = fresh;
  }
  if (p.until > now) return true;
  p.count++;
  p.last = now;
  if (p.count >= l.freeAttempts) p.until = now + delayOf(l, p.count);
  return false;
}

/** The overflow share of pairs a full table has no room for. */
function untrackedHeld(s: State, ip: string, now: number, max: number)
  : boolean {
  return overflow(s, "pair", ip, now, FAIL_WINDOW, max) !== null;
}

/** The right password: forget the guesses from this address. */
export function pairCleared(deps: HandlerDeps, email: string, ip: string)
  : void {
  stateOf(deps).pairs.m.delete(`${digest(email)}|${ip}`);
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
  let w = s.acct.get(userId);
  if (w === undefined || now - w.start >= HOUR) {
    w = { start: now, n: 0, span: HOUR, max: Number.MAX_SAFE_INTEGER };
    // The alert is best effort: with no room it is skipped.
    if (!s.acct.put(userId, w, now, s.max)) return;
  }
  w.n++;
  if (w.n === l.accountAlertFailures) {
    deps.log({ requestId, event: "auth.account-under-attack", userId,
      failures: w.n });
  }
}
