import { createHash } from "node:crypto";
import type { LoginRequest, LoginResponse, Me } from "@payroll/contract";
import type { Db } from "../db/db";
import type { HandlerDeps } from "../deps";
import type { Enter } from "../http/context";
import {
  accountFailed,
  gateIp,
  ipFailed,
  pairCleared,
  pairHeld,
} from "../http/auth-throttle";
import { UNKNOWN_IP } from "../http/client-ip";
import { ApiError } from "../http/errors";
import { membershipsOf, toUser, userById, type UserRow } from "./accounts";
import { hashPassword, verifyPassword } from "./password";
import { signInNetworkGate } from "../security/sign-in-network";
import { createSession } from "./session";
import { base32Decode, totpStep } from "./totp";

/**
 * Security policy (not statutory): 5 wrong passwords on a signed-in
 * check (MFA set-up) lock that check for 15 minutes. Sign-in itself
 * is throttled per (account, address) in http/auth-throttle.ts.
 */
export const MAX_FAILED_LOGINS = 5;
export const LOCK_MS = 15 * 60 * 1000;

export type PasswordOutcome = "ok" | "fail" | "locked";

const dummies = new Map<number, Promise<string>>();

/** A hash at the same cost, so unknown emails take as long as known. */
function dummyHash(deps: HandlerDeps): Promise<string> {
  const N = deps.passwordCost.N;
  if (!dummies.has(N)) {
    dummies.set(N, hashPassword("dummy password", deps.passwordCost,
      new Uint8Array(16)));
  }
  return dummies.get(N)!;
}

export const unixSeconds = (d: Date) => Math.floor(d.getTime() / 1000);

/**
 * Locks the user row, so one user's sign-in attempts (and password
 * checks) run one at a time and every failure is counted.
 */
export async function lockUser(tx: Db, by: { email?: string; id?: string })
  : Promise<UserRow | null> {
  const [row] = by.id !== undefined
    ? await tx.query<UserRow>("SELECT * FROM users WHERE id = $1 FOR UPDATE",
      [by.id])
    : await tx.query<UserRow>(
      "SELECT * FROM users WHERE lower(email) = lower($1) FOR UPDATE",
      [by.email]);
  return row ?? null;
}

export async function recordFailure(tx: Db, deps: HandlerDeps, id: string) {
  const until = new Date(deps.now().getTime() + LOCK_MS).toISOString();
  await tx.query(
    `UPDATE users SET
       locked_until = CASE WHEN failed_logins + 1 >= $2 THEN $3::timestamptz
         ELSE locked_until END,
       failed_logins = CASE WHEN failed_logins + 1 >= $2 THEN 0
         ELSE failed_logins + 1 END
     WHERE id = $1`, [id, MAX_FAILED_LOGINS, until]);
}

/** Password check on a row locked by `lockUser`; failures counted. */
export async function passwordCheck(tx: Db, deps: HandlerDeps, u: UserRow,
  password: string): Promise<PasswordOutcome> {
  if (u.locked_until !== null &&
    Date.parse(u.locked_until) > deps.now().getTime()) {
    return "locked";
  }
  // An account made by SSO has no password: never a match.
  if (u.password_hash !== null &&
    await verifyPassword(password, u.password_hash)) return "ok";
  await recordFailure(tx, deps, u.id);
  if (u.failed_logins + 1 >= MAX_FAILED_LOGINS) {
    deps.log({ event: "auth.account-locked", userId: u.id });
  }
  return "fail";
}

export function mfaSecret(deps: HandlerDeps, u: UserRow): Uint8Array | null {
  if (u.mfa_secret_enc === null) return null;
  return base32Decode(deps.keyring.decryptGlobal(
    `users:mfa_secret:${u.id}`, u.mfa_secret_enc));
}

/**
 * Accepts a matching code once: one UPDATE claims its step only when
 * no equal or later step was used, so parallel requests cannot both
 * pass. False for a wrong, stale or reused code.
 */
export async function consumeTotp(tx: Db, deps: HandlerDeps, u: UserRow,
  code: string): Promise<boolean> {
  const secret = mfaSecret(deps, u);
  if (secret === null) return false;
  const step = totpStep(secret, code, unixSeconds(deps.now()));
  if (step === null) return false;
  const claimed = await tx.query(
    `UPDATE users SET mfa_last_step = $2 WHERE id = $1
     AND (mfa_last_step IS NULL OR mfa_last_step < $2) RETURNING id`,
    [u.id, step]);
  return claimed.length === 1;
}

/** Wrong codes (after the right password) before a delay starts. */
export const TOTP_FREE_FAILURES = 5;
export const TOTP_DELAY_BASE_MS = 30_000;
/** The longest the delay grows to: short, so it cannot become a lock. */
export const TOTP_DELAY_MAX_MS = 5 * 60_000;

/** A count older than this (no counted attempt since) is forgotten. */
export const TOTP_DECAY_MS = 60 * 60_000;
/** Networks remembered per account as trusted for the code delay. */
const TRUSTED_NETS = 5;
/** Wrong codes a trusted network may try during a delay, per hour. */
export const TOTP_TRUSTED_CAP = 10;

/** A one-way key for (account, network); the network is never stored. */
const netKey = (userId: string, net: string) => createHash("sha256")
  .update(`${userId}|${net}`).digest("base64url").slice(0, 22);

/**
 * A code check with a delay that holds from every address. The count
 * is kept in the database and only grows after the password was
 * right, so a stranger cannot start it. Every attempt is counted
 * first, in one UPDATE that also refuses during a delay (the row lock
 * makes parallel attempts, here or at the SSO callback, queue and
 * count one by one); a code tried during the delay is not looked at,
 * right or wrong. Bounds: one delay is at most five minutes; a count
 * is forgotten after a quiet hour. A network that signed in with a
 * code before (the last five; never "unknown") may pass an active
 * delay, but its wrong codes are counted like any other and it has
 * its own cap of ten a quiet hour, after which it waits like the
 * rest. Success resets the counts and remembers the network. A delay
 * start is logged.
 */
export async function totpAttempt(tx: Db, deps: HandlerDeps, u: UserRow,
  code: string, net: string): Promise<boolean> {
  const key = netKey(u.id, net);
  const trusted = net !== UNKNOWN_IP &&
    (u.totp_trusted_nets ?? []).includes(key);
  const now = deps.now().toISOString();
  const old = `(totp_failed_at IS NULL OR totp_failed_at <
    $3::timestamptz - $6::numeric * interval '1 millisecond')`;
  const failures = `(CASE WHEN ${old} THEN 0 ELSE totp_failures END)`;
  const tfailures = `(CASE WHEN ${old} THEN 0
    ELSE totp_trusted_failures END)`;
  const [row] = await tx.query<{ totp_failures: number }>(
    `UPDATE users SET
       totp_failures = ${failures} + 1,
       totp_trusted_failures = CASE WHEN $7::boolean THEN ${tfailures} + 1
         ELSE ${tfailures} END,
       totp_failed_at = $3::timestamptz,
       totp_delay_until = GREATEST(
         CASE WHEN totp_delay_until > $3::timestamptz
           THEN totp_delay_until END,
         CASE WHEN ${failures} + 1 >= $2
           THEN $3::timestamptz + LEAST($4::numeric, $5::numeric *
             power(2, ${failures} + 1 - $2)) * interval '1 millisecond'
           END)
     WHERE id = $1 AND (totp_delay_until IS NULL
       OR totp_delay_until <= $3::timestamptz
       OR ($7::boolean AND ${tfailures} < $8))
     RETURNING totp_failures`,
    [u.id, TOTP_FREE_FAILURES, now, TOTP_DELAY_MAX_MS,
      TOTP_DELAY_BASE_MS, TOTP_DECAY_MS, trusted, TOTP_TRUSTED_CAP]);
  if (row === undefined) return false;
  if (row.totp_failures >= TOTP_FREE_FAILURES) {
    deps.log({ event: "auth.totp-delay-started", userId: u.id,
      failures: row.totp_failures });
  }
  if (!(u.mfa_enrolled && await consumeTotp(tx, deps, u, code))) {
    return false;
  }
  await tx.query(
    `UPDATE users SET totp_failures = 0, totp_trusted_failures = 0,
       totp_delay_until = NULL, totp_failed_at = NULL,
       totp_trusted_nets = CASE WHEN $4::boolean THEN (ARRAY[$2::text] ||
         array_remove(totp_trusted_nets, $2::text))[1:$3::int]
         ELSE totp_trusted_nets END
     WHERE id = $1`, [u.id, key, TRUSTED_NETS, net !== UNKNOWN_IP]);
  return true;
}

type Outcome =
  | { kind: "ok"; userId: string; mfa: boolean }
  | { kind: "fail"; userId: string | null };

/** Where a sign-in came from, for throttling and security events. */
export interface Net {
  ip: string;
  /** The address the sign-in network list reads (null: unreadable). */
  address: string | null;
  requestId: string;
}

/**
 * The password and code check. Every way to fail (no such account, a
 * service account, an SSO-only account with no password, a wrong
 * password, a wrong code) burns one hash at the same cost and returns
 * the same outcome, so neither the answer nor its timing says which.
 * The database lock is not used here: it belongs to the signed-in
 * checks (`passwordCheck`), because anyone can type a wrong password.
 */
async function check(tx: Db, deps: HandlerDeps, b: LoginRequest,
  net: string): Promise<Outcome> {
  const u = await lockUser(tx, { email: b.email });
  // API key service users never sign in with a password.
  if (u === null || u.kind === "service" || u.password_hash === null) {
    await verifyPassword(b.password, await dummyHash(deps));
    return { kind: "fail", userId: null };
  }
  if (!await verifyPassword(b.password, u.password_hash)) {
    return { kind: "fail", userId: u.id };
  }
  if (b.totp !== undefined && !await totpAttempt(tx, deps, u, b.totp,
    net)) {
    return { kind: "fail", userId: u.id };
  }
  await tx.query("UPDATE users SET failed_logins = 0, locked_until = NULL" +
    " WHERE id = $1", [u.id]);
  return { kind: "ok", userId: u.id, mfa: b.totp !== undefined };
}

export function credentialError(outcome: "fail" | "locked"): ApiError {
  return new ApiError(outcome === "locked" ? "ACCOUNT_LOCKED"
    : "INVALID_CREDENTIALS");
}

/**
 * Every sign-in password check goes through here. In order: the
 * address limit (429, before any hashing), the (account, address)
 * delay (answered like a wrong password, after burning one hash so
 * the time matches), then the check. One answer, 401
 * INVALID_CREDENTIALS, for unknown, wrong and delayed. Failures are
 * logged as security events by user id, never with the email.
 */
export async function verifyCredentials(enter: Enter, deps: HandlerDeps,
  b: LoginRequest, net: Net): Promise<{ userId: string; mfa: boolean }> {
  await gateIp(enter, deps, net.ip, "auth");
  if (await pairHeld(enter, deps, b.email, net.ip)) {
    await verifyPassword(b.password, await dummyHash(deps));
    deps.log({ requestId: net.requestId, event: "auth.login-held",
      ip: net.ip });
    throw credentialError("fail");
  }
  const out = await enter({ companyId: null, userId: null },
    (tx) => check(tx, deps, b, net.ip));
  if (out.kind === "ok") {
    await pairCleared(enter, b.email, net.ip);
    return out;
  }
  await ipFailed(enter, deps, net.ip);
  deps.log({ requestId: net.requestId, event: "auth.login-failed",
    userId: out.userId, ip: net.ip });
  if (out.userId !== null) {
    await accountFailed(enter, deps, out.userId, net.requestId);
  }
  throw credentialError("fail");
}

/** Session, user and memberships. `tx` must have app.user_id set. */
export async function signedIn(tx: Db, deps: HandlerDeps, userId: string,
  mfa: boolean, authMethod = "password", ssoOrg: string | null = null)
  : Promise<LoginResponse> {
  const s = await createSession(tx, deps, userId, mfa, authMethod, ssoOrg);
  const user = await userById(tx, userId);
  return { token: s.token, expiresAt: s.expiresAt, user: toUser(user!),
    memberships: await membershipsOf(tx, userId) };
}

export async function login(enter: Enter, deps: HandlerDeps,
  b: LoginRequest, net: Net): Promise<LoginResponse> {
  const out = await verifyCredentials(enter, deps, b, net);
  // Only now, with the password right: a wrong password gets the same
  // answer from any address.
  const refused = await signInNetworkGate(enter, deps, out.userId,
    net.address);
  if (refused !== null) throw refused;
  return enter({ companyId: null, userId: out.userId },
    (tx) => signedIn(tx, deps, out.userId, out.mfa));
}

export async function meOf(tx: Db, u: UserRow,
  session: { mfa: boolean; expiresAt: string }): Promise<Me> {
  return { user: toUser(u), memberships: await membershipsOf(tx, u.id),
    session: { mfa: session.mfa, expiresAt: session.expiresAt } };
}
