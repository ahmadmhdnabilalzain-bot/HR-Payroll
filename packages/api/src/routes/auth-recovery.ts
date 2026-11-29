import type {
  MfaRecoverRequest,
  PasswordChange,
  PasswordConfirm,
  PasswordResetConfirm,
  PasswordResetRequest,
} from "@payroll/contract";
import { appendAudit } from "../audit/audit";
import { sha256Hex } from "../audit/canonical";
import { userByEmail, userById } from "../auth/accounts";
import {
  credentialError,
  lockUser,
  meOf,
  passwordCheck,
  recordFailure,
} from "../auth/login";
import { hashPassword } from "../auth/password";
import { assertPasswordAllowed } from "../auth/password-policy";
import {
  auditForPerson,
  claimResetToken,
  clearSecondStep,
  createResetToken,
  endAllSessions,
  issueRecoveryCodes,
  otherCompanies,
  retireRecoveryCodes,
  spendRecoveryCode,
} from "../auth/recovery";
import { revokeOtherSessions } from "../auth/session";
import type { AppDeps, HandlerDeps } from "../deps";
import { gateIp } from "../http/auth-throttle";
import { Refuse, register, type App, type ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";

/** Locks the caller's row and checks a password (lockout applies). */
async function reauthenticate(ctx: ReqCtx, password: string) {
  const u = (await lockUser(ctx.tx, { id: ctx.user!.id }))!;
  const pw = await passwordCheck(ctx.tx, ctx.deps, u, password);
  return { u, refused: pw === "ok" ? null : pw };
}

const log = (ctx: ReqCtx, event: string) =>
  ctx.deps.log({ requestId: ctx.requestId, event, userId: ctx.user!.id });

async function setPassword(tx: ReqCtx["tx"], deps: HandlerDeps,
  userId: string, password: string): Promise<void> {
  const hash = await hashPassword(password, deps.passwordCost,
    deps.randomBytes(16));
  await tx.query(
    `UPDATE users SET password_hash = $2, failed_logins = 0,
       locked_until = NULL WHERE id = $1`, [userId, hash]);
}

/** POST /v1/auth/password: the current password, then a new one. */
async function changePassword(ctx: ReqCtx<PasswordChange>) {
  const { u, refused } = await reauthenticate(ctx, ctx.body.currentPassword);
  if (refused !== null) return new Refuse(credentialError(refused));
  assertPasswordAllowed(ctx.body.newPassword, { email: u.email,
    displayName: u.display_name });
  await setPassword(ctx.tx, ctx.deps, u.id, ctx.body.newPassword);
  await revokeOtherSessions(ctx.tx, u.id, ctx.session!.tokenHash,
    ctx.deps.now());
  await auditForPerson(ctx.tx, ctx.deps, u.id, "account.password-changed",
    u.id);
  log(ctx, "auth.password-changed");
  return null;
}

/** POST /v1/auth/sessions/revoke-all: every session, this one too. */
async function signOutEverywhere(ctx: ReqCtx<PasswordConfirm>) {
  const { u, refused } = await reauthenticate(ctx, ctx.body.password);
  if (refused !== null) return new Refuse(credentialError(refused));
  await endAllSessions(ctx.tx, u.id, ctx.deps.now());
  await auditForPerson(ctx.tx, ctx.deps, u.id, "account.signed-out-everywhere",
    u.id);
  log(ctx, "auth.signed-out-everywhere");
  return null;
}

function resetEmail(deps: HandlerDeps, secret: string) {
  const base = deps.channels.publicAppBaseUrl;
  const link = base === null ? secret
    : `${base.replace(/\/+$/, "")}/#/reset-password?token=${secret}`;
  return {
    subject: "Reset your password",
    text: "Someone asked to reset the password of this account. To " +
      `choose a new one, open this link within 30 minutes:\n\n${link}\n\n` +
      "If this was not you, ignore this email: nothing changes. Your " +
      "authenticator and recovery codes are not affected.\n",
  };
}

/**
 * POST /v1/auth/password-reset. Always the same empty answer: whether
 * the address has an account, a password, or was throttled for the
 * account, nothing in the answer differs. The link goes by email only
 * and is never logged. The email is sent after the answer is ready
 * (not awaited), so a send does not show in the response time.
 */
async function requestPasswordReset(ctx: ReqCtx<PasswordResetRequest>) {
  const { deps } = ctx;
  await gateIp(ctx.enter, deps, ctx.clientIp, "reset");
  const made = await ctx.enter({ companyId: null, userId: null },
    async (tx) => {
      const u = await userByEmail(tx, ctx.body.email);
      // A service account or an SSO-only account has no password.
      if (u === null || u.kind === "service" || u.password_hash === null) {
        return null;
      }
      const secret = await createResetToken(tx, deps, u.id);
      return secret === null ? null : { secret, to: u.email, id: u.id };
    });
  if (made !== null) {
    deps.log({ requestId: ctx.requestId, event: "auth.reset-requested",
      userId: made.id });
    const m = resetEmail(deps, made.secret);
    void deps.channels.email.send({ to: made.to, subject: m.subject,
      text: m.text,
      idempotencyKey: `reset-${sha256Hex(made.secret).slice(0, 24)}` })
      .catch(() => deps.log({ requestId: ctx.requestId,
        event: "auth.reset-email-failed", userId: made.id }));
  }
  return null;
}

/**
 * POST /v1/auth/password-reset/confirm. The token is spent in the same
 * transaction that sets the password, so a refused new password leaves
 * the link usable; every session ends; the second step stays as it
 * was; no session is returned.
 */
async function confirmPasswordReset(ctx: ReqCtx<PasswordResetConfirm>) {
  const { deps } = ctx;
  await gateIp(ctx.enter, deps, ctx.clientIp, "auth");
  await ctx.enter({ companyId: null, userId: null }, async (tx) => {
    const userId = await claimResetToken(tx, deps, ctx.body.token);
    if (userId === null) throw new ApiError("RESET_TOKEN_INVALID");
    const u = (await lockUser(tx, { id: userId }))!;
    assertPasswordAllowed(ctx.body.newPassword, { email: u.email,
      displayName: u.display_name });
    await setPassword(tx, deps, userId, ctx.body.newPassword);
    await endAllSessions(tx, userId, deps.now());
    await auditForPerson(tx, deps, userId, "account.password-reset", userId);
    deps.log({ requestId: ctx.requestId, event: "auth.password-reset",
      userId });
  });
  return null;
}

/** POST /v1/auth/mfa/recovery-codes: a new set, shown once. */
async function recoveryCodes(ctx: ReqCtx<PasswordConfirm>) {
  const { u, refused } = await reauthenticate(ctx, ctx.body.password);
  if (refused !== null) return new Refuse(credentialError(refused));
  if (!u.mfa_enrolled) throw new ApiError("MFA_ENROLMENT_REQUIRED");
  const codes = await issueRecoveryCodes(ctx.tx, ctx.deps, u.id);
  await auditForPerson(ctx.tx, ctx.deps, u.id,
    "account.recovery-codes-issued", u.id, { count: codes.length });
  log(ctx, "mfa.recovery-codes-issued");
  return { codes };
}

/**
 * POST /v1/auth/mfa/recover: the password and one unused recovery code
 * take the second step off the account (reachable from the limited
 * session, which has the password only). Wrong answers count against
 * the same five-failure lock as a wrong password. Other sessions end;
 * the account must set the second step up again.
 */
async function recoverMfa(ctx: ReqCtx<MfaRecoverRequest>) {
  const { deps } = ctx;
  const { u, refused } = await reauthenticate(ctx, ctx.body.password);
  if (refused !== null) return new Refuse(credentialError(refused));
  if (!u.mfa_enrolled) throw new ApiError("MFA_ENROLMENT_REQUIRED");
  if (!await spendRecoveryCode(ctx.tx, deps, u.id, ctx.body.recoveryCode)) {
    await recordFailure(ctx.tx, deps, u.id);
    log(ctx, "mfa.recovery-failed");
    return new Refuse(new ApiError("MFA_CODE_INVALID"));
  }
  await clearSecondStep(ctx.tx, u.id);
  await retireRecoveryCodes(ctx.tx, deps, u.id);
  await revokeOtherSessions(ctx.tx, u.id, ctx.session!.tokenHash,
    deps.now());
  await auditForPerson(ctx.tx, deps, u.id, "account.second-step-recovered",
    u.id);
  log(ctx, "mfa.recovered");
  return meOf(ctx.tx, { ...u, mfa_enrolled: false }, ctx.session!);
}

/**
 * POST /v1/users/{id}/mfa-reset: an owner (with a recent code) takes
 * the second step off a member's account. Refused for an owner (they
 * use a recovery code, or another owner), for oneself, for a service
 * account, and for a person who is also a member of another company
 * (that account is not this company's to reset). Audited here.
 */
async function resetUserMfa(ctx: ReqCtx<unknown, unknown, { id: string }>) {
  const { deps, tx } = ctx;
  const companyId = ctx.tenant!.companyId;
  const target = ctx.params.id;
  const [m] = await tx.query<{ role: string }>(
    `SELECT role FROM memberships WHERE company_id = $1 AND user_id = $2
       AND revoked_at IS NULL`, [companyId, target]);
  const u = m === undefined ? null : await userById(tx, target);
  if (m === undefined || u === null) throw new ApiError("NOT_FOUND");
  if (m.role === "owner" || target === ctx.user!.id ||
    u.kind === "service" ||
    await otherCompanies(tx, target, companyId) > 0) {
    throw new ApiError("MFA_RESET_NOT_ALLOWED");
  }
  await lockUser(tx, { id: target });
  await clearSecondStep(tx, target);
  await retireRecoveryCodes(tx, deps, target);
  await endAllSessions(tx, target, deps.now());
  await appendAudit(tx, { companyId, at: deps.now().toISOString(),
    actorUserId: ctx.user!.id, action: "account.second-step-reset",
    entityType: "user", entityId: target, data: {} });
  const [row] = await tx.query<{ email: string; display_name: string;
    employee_id: string | null }>(
    `SELECT u.email, u.display_name, m.employee_id FROM memberships m
     JOIN users u ON u.id = m.user_id
     WHERE m.company_id = $1 AND m.user_id = $2`, [companyId, target]);
  return { userId: target, email: row!.email,
    displayName: row!.display_name, role: m.role,
    employeeId: row!.employee_id, mfaEnrolled: false };
}

export function registerRecoveryRoutes(app: App, deps: AppDeps): void {
  register(app, deps, "changePassword", changePassword);
  register(app, deps, "signOutEverywhere", signOutEverywhere);
  register(app, deps, "requestPasswordReset", requestPasswordReset);
  register(app, deps, "confirmPasswordReset", confirmPasswordReset);
  register(app, deps, "issueRecoveryCodes", recoveryCodes);
  register(app, deps, "recoverMfa", recoverMfa);
  register(app, deps, "resetUserMfa", resetUserMfa);
}
