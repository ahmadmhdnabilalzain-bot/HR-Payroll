import { sha256Hex } from "../audit/canonical";
import { appendAudit } from "../audit/audit";
import type { Db } from "../db/db";
import type { HandlerDeps } from "../deps";
import { membershipsOf } from "./accounts";

/** A reset link is good for 30 minutes (a product default). */
export const RESET_TOKEN_MS = 30 * 60_000;
/** Most reset links made for one account in an hour. */
export const RESETS_PER_ACCOUNT_PER_HOUR = 3;
/** Recovery codes issued at once. */
export const RECOVERY_CODE_COUNT = 8;

const hash = (secret: string) => sha256Hex(secret);

/** Recovery code text: two groups of five from an unambiguous set. */
const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";

function groupOf(deps: HandlerDeps): string {
  const bytes = deps.randomBytes(5);
  return Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join("");
}

/** Normal form of a typed code: lower case, no spaces or dashes. */
export const normaliseCode = (code: string) =>
  code.toLowerCase().replace(/[\s-]+/g, "");

/** Makes one reset token; returns its secret (shown once, by email). */
export async function createResetToken(tx: Db, deps: HandlerDeps,
  userId: string): Promise<string | null> {
  const now = deps.now();
  const since = new Date(now.getTime() - 3_600_000).toISOString();
  const [r] = await tx.query<{ n: number }>(
    `SELECT count(*)::int AS n FROM password_resets
     WHERE user_id = $1 AND created_at > $2`, [userId, since]);
  // Over the hourly count: no new link, and the caller answers the same.
  if ((r?.n ?? 0) >= RESETS_PER_ACCOUNT_PER_HOUR) return null;
  const secret = Buffer.from(deps.randomBytes(32)).toString("base64url");
  await tx.query(
    `INSERT INTO password_resets (token_hash, user_id, created_at,
       expires_at) VALUES ($1, $2, $3, $4)`,
    [hash(secret), userId, now.toISOString(),
      new Date(now.getTime() + RESET_TOKEN_MS).toISOString()]);
  return secret;
}

/**
 * Spends a reset token: one UPDATE claims it only while it is unused
 * and unexpired, so two parallel uses cannot both pass. The user id,
 * or null for an unknown, used or expired token.
 */
export async function claimResetToken(tx: Db, deps: HandlerDeps,
  secret: string): Promise<string | null> {
  const now = deps.now().toISOString();
  const [row] = await tx.query<{ user_id: string }>(
    `UPDATE password_resets SET used_at = $2
     WHERE token_hash = $1 AND used_at IS NULL AND expires_at > $2
     RETURNING user_id`, [hash(secret), now]);
  return row?.user_id ?? null;
}

/** A new set of recovery codes; every earlier unused code is replaced. */
export async function issueRecoveryCodes(tx: Db, deps: HandlerDeps,
  userId: string): Promise<string[]> {
  const now = deps.now().toISOString();
  await tx.query(
    `UPDATE mfa_recovery_codes SET spent_at = $2, spent_reason = 'replaced'
     WHERE user_id = $1 AND spent_at IS NULL`, [userId, now]);
  const codes: string[] = [];
  for (let i = 0; i < RECOVERY_CODE_COUNT; i++) {
    const code = `${groupOf(deps)}-${groupOf(deps)}`;
    codes.push(code);
    await tx.query(
      `INSERT INTO mfa_recovery_codes (code_hash, user_id, created_at)
       VALUES ($1, $2, $3)`, [hash(normaliseCode(code)), userId, now]);
  }
  return codes;
}

/** Spends one unused recovery code of the user (single use). */
export async function spendRecoveryCode(tx: Db, deps: HandlerDeps,
  userId: string, code: string): Promise<boolean> {
  const rows = await tx.query(
    `UPDATE mfa_recovery_codes SET spent_at = $3, spent_reason = 'used'
     WHERE code_hash = $1 AND user_id = $2 AND spent_at IS NULL
     RETURNING code_hash`,
    [hash(normaliseCode(code)), userId, deps.now().toISOString()]);
  return rows.length === 1;
}

/** Retires every unused recovery code (the second step was reset). */
export async function retireRecoveryCodes(tx: Db, deps: HandlerDeps,
  userId: string): Promise<void> {
  await tx.query(
    `UPDATE mfa_recovery_codes SET spent_at = $2, spent_reason = 'reset'
     WHERE user_id = $1 AND spent_at IS NULL`,
    [userId, deps.now().toISOString()]);
}

/** Takes the second step off the account: it must be set up again. */
export async function clearSecondStep(tx: Db, userId: string)
  : Promise<void> {
  await tx.query(
    `UPDATE users SET mfa_enrolled = false, mfa_secret_enc = NULL,
       mfa_last_step = NULL, totp_failures = 0, totp_trusted_failures = 0,
       totp_delay_until = NULL, totp_failed_at = NULL,
       totp_trusted_nets = '{}'
     WHERE id = $1`, [userId]);
}

/** Ends every live session of the user, the one in use included. */
export async function endAllSessions(tx: Db, userId: string, now: Date)
  : Promise<void> {
  await tx.query(
    `UPDATE sessions SET expires_at = $2 WHERE user_id = $1
     AND expires_at > $2`, [userId, now.toISOString()]);
}

/**
 * One audit line in each company where the person has a live
 * membership: the chain is per company, a person is not. Ids and
 * words only, never a secret. The company setting moves for each line
 * and is put back.
 */
export async function auditForPerson(tx: Db, deps: HandlerDeps,
  userId: string, action: string, actorUserId: string | null,
  data: Record<string, number | string> = {}): Promise<void> {
  const at = deps.now().toISOString();
  const memberships = await actingAs(tx, userId,
    () => membershipsOf(tx, userId));
  for (const m of memberships) {
    await tx.query("SELECT set_config('app.company_id', $1, true)",
      [m.companyId]);
    await appendAudit(tx, { companyId: m.companyId, at, actorUserId,
      action, entityType: "user", entityId: userId, data });
  }
  await tx.query("SELECT set_config('app.company_id', '', true)");
}

/**
 * Runs `fn` as the person `userId` with no company: the only way row
 * level security shows a person their own memberships. Both settings
 * are put back afterwards.
 */
export async function actingAs<T>(tx: Db, userId: string,
  fn: () => Promise<T>): Promise<T> {
  const [prev] = await tx.query<{ u: string; c: string }>(
    `SELECT coalesce(current_setting('app.user_id', true), '') AS u,
       coalesce(current_setting('app.company_id', true), '') AS c`);
  await tx.query(
    `SELECT set_config('app.user_id', $1, true),
       set_config('app.company_id', '', true)`, [userId]);
  try {
    return await fn();
  } finally {
    await tx.query(
      `SELECT set_config('app.user_id', $1, true),
         set_config('app.company_id', $2, true)`,
      [prev?.u ?? "", prev?.c ?? ""]);
  }
}

/**
 * How many companies, besides `exceptCompany`, the person is a live
 * member of. Their own memberships are visible to row level security
 * only as that person, hence `actingAs`.
 */
export async function otherCompanies(tx: Db, userId: string,
  exceptCompany: string): Promise<number> {
  return actingAs(tx, userId, async () => {
    const [r] = await tx.query<{ n: number }>(
      `SELECT count(*)::int AS n FROM memberships
       WHERE user_id = $1 AND revoked_at IS NULL AND company_id <> $2`,
      [userId, exceptCompany]);
    return r?.n ?? 0;
  });
}
