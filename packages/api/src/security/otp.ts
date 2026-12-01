import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

/**
 * One-time codes for the mobile-code sign-in step. Pure: the clock is
 * a number of milliseconds passed in, and randomness comes from an
 * injected source, so every rule here is testable with fixed values.
 *
 * Policy (security policy, not statutory):
 * - a code lives 5 minutes; it is expired when now >= issuedAt + 5 min;
 * - 5 wrong codes lock the challenge; a new code starts a new one;
 * - a new code may be asked for 30 seconds after the last;
 * - a code works once.
 * Only a salt and an HMAC-SHA256 digest of the code are kept, never the
 * code itself.
 */
export const CODE_DIGITS = 6;
export const CODE_TTL_MS = 5 * 60_000;
export const MAX_ATTEMPTS = 5;
export const RESEND_WAIT_MS = 30_000;

const SALT_BYTES = 16;
const ID_BYTES = 16;
const CODE_SPACE = 10 ** CODE_DIGITS;

/** A uniform number in [0, 1). Injected so tests can fix it. */
export type Random = () => number;

/**
 * The production source: 48 bits from the OS CSPRNG, scaled to [0, 1).
 * 2^48 is exact in a double, so every value is uniform and < 1. Callers
 * must not pass a non-cryptographic source (Math.random) in production.
 */
export const cryptoRandom: Random = () =>
  randomBytes(6).readUIntBE(0, 6) / 2 ** 48;

/** What is stored. No field holds the code. */
export interface Challenge {
  id: string;
  issuedAt: number;
  /** Hex. Random per challenge; the HMAC key. */
  salt: string;
  /** Hex HMAC-SHA256 of the code, keyed by `salt`. */
  digest: string;
  attempts: number;
  /** Set (to the time of use) once the code has been accepted. */
  usedAt: number | null;
}

export type CodeOutcome = "ok" | "wrong" | "expired" | "locked" | "used";

export interface IssuedCode {
  /** Given to the person by text message only; never stored. */
  code: string;
  challenge: Challenge;
}

export interface VerifyResult {
  outcome: CodeOutcome;
  challenge: Challenge;
  attemptsLeft: number;
}

function unit(random: Random): number {
  const r = random();
  if (!(r >= 0 && r < 1)) throw new RangeError("random must be in [0, 1)");
  return r;
}

function bytesFrom(random: Random, n: number): Buffer {
  const out = Buffer.alloc(n);
  for (let i = 0; i < n; i++) out[i] = Math.floor(unit(random) * 256);
  return out;
}

/** Six digits, zero padded: 123 becomes "000123". */
export function codeFrom(random: Random): string {
  return Math.floor(unit(random) * CODE_SPACE)
    .toString().padStart(CODE_DIGITS, "0");
}

/** Only six ASCII digits are a code; anything else is simply wrong. */
export function isCodeShape(code: string): boolean {
  return /^\d{6}$/.test(code);
}

export function digestOf(salt: string, code: string): string {
  return createHmac("sha256", Buffer.from(salt, "hex"))
    .update(code).digest("hex");
}

/** Constant-time comparison of two hex digests. */
export function sameDigest(a: string, b: string): boolean {
  const x = Buffer.from(a, "hex");
  const y = Buffer.from(b, "hex");
  return x.length === y.length && timingSafeEqual(x, y);
}

/**
 * A new challenge. The code is drawn first, then the id and the salt.
 * Callers send `code` by text message and keep only `challenge`.
 */
export function issueCode(
  now: number,
  random: Random = cryptoRandom,
): IssuedCode {
  const code = codeFrom(random);
  const id = bytesFrom(random, ID_BYTES).toString("base64url");
  const salt = bytesFrom(random, SALT_BYTES).toString("hex");
  const challenge: Challenge = {
    id,
    issuedAt: now,
    salt,
    digest: digestOf(salt, code),
    attempts: 0,
    usedAt: null,
  };
  return { code, challenge };
}

/** The moment a code stops working: issuedAt + 5 minutes. */
export function expiresAt(c: Challenge): number {
  return c.issuedAt + CODE_TTL_MS;
}

export function isExpired(c: Challenge, now: number): boolean {
  return now >= expiresAt(c);
}

/** Milliseconds until a new code may be asked for (0 when it may). */
export function resendWaitMs(c: Challenge, now: number): number {
  return Math.max(0, c.issuedAt + RESEND_WAIT_MS - now);
}

/** Whole seconds to show for the resend wait, rounded up. */
export function resendAfterSeconds(c: Challenge, now: number): number {
  return Math.ceil(resendWaitMs(c, now) / 1000);
}

/** Whole seconds left on the code, rounded up; 0 once expired. */
export function expiresInSeconds(c: Challenge, now: number): number {
  return Math.max(0, Math.ceil((expiresAt(c) - now) / 1000));
}

/**
 * Checks a code against a challenge. Order: used, locked, expired (an
 * expired code does not count as an attempt), then the comparison. A
 * wrong code counts; the fifth one locks the challenge.
 */
export function verifyCode(c: Challenge, code: string,
  now: number): VerifyResult {
  const left = (n: number) => Math.max(0, MAX_ATTEMPTS - n);
  if (c.usedAt !== null) {
    return { outcome: "used", challenge: c, attemptsLeft: 0 };
  }
  if (c.attempts >= MAX_ATTEMPTS) {
    return { outcome: "locked", challenge: c, attemptsLeft: 0 };
  }
  if (isExpired(c, now)) {
    return { outcome: "expired", challenge: c, attemptsLeft: left(c.attempts) };
  }
  const matches = isCodeShape(code) &&
    sameDigest(digestOf(c.salt, code), c.digest);
  if (matches) {
    const used = { ...c, usedAt: now };
    return { outcome: "ok", challenge: used, attemptsLeft: left(c.attempts) };
  }
  const attempts = c.attempts + 1;
  const next = { ...c, attempts };
  if (attempts >= MAX_ATTEMPTS) {
    return { outcome: "locked", challenge: next, attemptsLeft: 0 };
  }
  return { outcome: "wrong", challenge: next, attemptsLeft: left(attempts) };
}
