import type {
  LoginRequest,
  LoginResponse,
  MfaConfirmRequest,
  MfaEnrolRequest,
  MfaStepUpRequest,
  SignupRequest,
} from "@payroll/contract";
import { appendAudit } from "../audit/audit";
import { insertMembership, insertUser, userByEmail } from
  "../auth/accounts";
import {
  consumeTotp,
  credentialError,
  lockUser,
  login,
  meOf,
  passwordCheck,
  signedIn,
  totpAttempt,
} from "../auth/login";
import { hashPassword } from "../auth/password";
import { assertPasswordAllowed } from "../auth/password-policy";
import { gateIp } from "../http/auth-throttle";
import {
  expireSession,
  markMfa,
  revokeOtherSessions,
} from "../auth/session";
import { base32Encode } from "../auth/totp";
import type { Db } from "../db/db";
import type { AppDeps } from "../deps";
import { Refuse, register, type App, type ReqCtx } from "../http/context";
import { seedStarterTemplates } from "../letters/template-store";
import { createTenantRows } from "../tenant/provision";
import { ApiError } from "../http/errors";

const ISSUER = "HR Payroll";

const isUniqueViolation = (e: unknown) =>
  (e as { code?: unknown }).code === "23505";

/**
 * The answer for an email that already has an account. It does not
 * say so (no 409 EMAIL_TAKEN). The hash was computed first, so the
 * time matches a new signup. A new signup still returns a session and
 * this does not, so the two can be told apart until signup needs a
 * confirmed email: the address limit is what bounds that.
 */
const signupRefused = () => new ApiError("VALIDATION_FAILED",
  "The account could not be created");

async function createAll(tx: Db, ctx: ReqCtx<SignupRequest>,
  passwordHash: string, ids: { companyId: string; userId: string })
  : Promise<LoginResponse> {
  const { deps, body: b } = ctx;
  const at = deps.now().toISOString();
  if (await userByEmail(tx, b.email) !== null) throw signupRefused();
  await insertUser(tx, { id: ids.userId, email: b.email,
    displayName: b.displayName, passwordHash, at });
  await tx.query(
    `INSERT INTO companies (id, name, dek_wrapped, created_at)
     VALUES ($1, $2, $3, $4)`, [ids.companyId, b.companyName,
      deps.keyring.wrapNewDek(ids.companyId).dekWrapped, at]);
  await insertMembership(tx, { ...ids, role: "owner", employeeId: null,
    at });
  await appendAudit(tx, { companyId: ids.companyId, at,
    actorUserId: ids.userId, action: "company.created",
    entityType: "company", entityId: ids.companyId, data: {} });
  await createTenantRows(tx, { ...ids, at, newId: deps.newId });
  await seedStarterTemplates(tx, ids.companyId, ids.userId, at, deps.newId);
  return signedIn(tx, deps, ids.userId, false);
}

async function signup(ctx: ReqCtx<SignupRequest>) {
  const { deps } = ctx;
  // Closed on a deployed API (SIGNUP_ENABLED): refused before any work,
  // with no reason, as if the route were not there.
  if (deps.signupEnabled !== true) throw new ApiError("NOT_FOUND");
  await gateIp(ctx.enter, deps, ctx.clientIp, "signup");
  assertPasswordAllowed(ctx.body.password, { email: ctx.body.email,
    displayName: ctx.body.displayName });
  const ids = { companyId: deps.newId(), userId: deps.newId() };
  const hash = await hashPassword(ctx.body.password, deps.passwordCost,
    deps.randomBytes(16));
  try {
    return await ctx.enter(ids, (tx) => createAll(tx, ctx, hash, ids));
  } catch (e) {
    if (isUniqueViolation(e)) throw signupRefused();
    throw e;
  }
}

/** Locks the caller's row and checks the password (lockout applies). */
async function reauthenticate(ctx: ReqCtx<{ password: string }>) {
  const u = (await lockUser(ctx.tx, { id: ctx.user!.id }))!;
  const pw = await passwordCheck(ctx.tx, ctx.deps, u, ctx.body.password);
  return { u, refused: pw === "ok" ? null : pw };
}

function securityLog(ctx: ReqCtx, event: string): void {
  ctx.deps.log({ requestId: ctx.requestId, event, userId: ctx.user!.id });
}

async function enrolMfa(ctx: ReqCtx<MfaEnrolRequest>) {
  const { deps } = ctx;
  const { u, refused } = await reauthenticate(ctx);
  if (refused !== null) return new Refuse(credentialError(refused));
  // Checked on the locked row: a parallel confirm cannot be overwritten.
  if (u.mfa_enrolled) throw new ApiError("MFA_ALREADY_ENROLLED");
  const secret = base32Encode(deps.randomBytes(20));
  const enc = deps.keyring.encryptGlobal(`users:mfa_secret:${u.id}`,
    secret);
  await ctx.tx.query("UPDATE users SET mfa_secret_enc = $2 WHERE id = $1",
    [u.id, enc]);
  await revokeOtherSessions(ctx.tx, u.id, ctx.session!.tokenHash,
    deps.now());
  securityLog(ctx, "mfa.enrolment-started");
  const label = encodeURIComponent(`${ISSUER}:${u.email}`);
  const issuer = encodeURIComponent(ISSUER);
  return { secret, otpauthUrl: `otpauth://totp/${label}?secret=${secret}` +
    `&issuer=${issuer}&algorithm=SHA1&digits=6&period=30` };
}

/**
 * A fresh code on this session. It counts as a failed attempt on the
 * same per-account delay as a sign-in with a wrong code (the failure
 * is committed, then answered). On success the session is an MFA
 * session as of now, which is what the `recentMfa` routes read.
 */
async function stepUp(ctx: ReqCtx<MfaStepUpRequest>) {
  const { deps, session } = ctx;
  const u = (await lockUser(ctx.tx, { id: ctx.user!.id }))!;
  if (!u.mfa_enrolled) throw new ApiError("MFA_ENROLMENT_REQUIRED");
  if (!await totpAttempt(ctx.tx, deps, u, ctx.body.code, ctx.clientIp)) {
    securityLog(ctx, "mfa.step-up-failed");
    return new Refuse(new ApiError("MFA_CODE_INVALID"));
  }
  await markMfa(ctx.tx, session!.tokenHash, deps.now());
  securityLog(ctx, "mfa.step-up");
  return meOf(ctx.tx, u, { mfa: true, expiresAt: session!.expiresAt });
}

/** Does not upgrade this session: sign in with a code for an MFA one. */
async function confirmMfa(ctx: ReqCtx<MfaConfirmRequest>) {
  const { deps, session } = ctx;
  const { u, refused } = await reauthenticate(ctx);
  if (refused !== null) return new Refuse(credentialError(refused));
  if (u.mfa_enrolled) throw new ApiError("MFA_ALREADY_ENROLLED");
  if (u.mfa_secret_enc === null) throw new ApiError("MFA_NOT_STARTED");
  if (!await consumeTotp(ctx.tx, deps, u, ctx.body.code)) {
    throw new ApiError("MFA_CODE_INVALID");
  }
  await ctx.tx.query("UPDATE users SET mfa_enrolled = true WHERE id = $1",
    [u.id]);
  await revokeOtherSessions(ctx.tx, u.id, session!.tokenHash, deps.now());
  securityLog(ctx, "mfa.enrolled");
  return meOf(ctx.tx, { ...u, mfa_enrolled: true }, session!);
}

export function registerAuthRoutes(app: App, deps: AppDeps): void {
  register(app, deps, "health", async () => ({ status: "ok" }));
  register(app, deps, "signup", signup);
  register(app, deps, "login", (ctx: ReqCtx<LoginRequest>) =>
    login(ctx.enter, ctx.deps, ctx.body, { ip: ctx.clientIp,
      address: ctx.address, requestId: ctx.requestId }));
  register(app, deps, "logout", async (ctx) => {
    await expireSession(ctx.tx, ctx.session!.tokenHash, ctx.deps.now());
    return null;
  });
  register(app, deps, "getMe", (ctx) =>
    meOf(ctx.tx, ctx.user!, ctx.session!));
  register(app, deps, "enrolMfa", enrolMfa);
  register(app, deps, "confirmMfa", confirmMfa);
  register(app, deps, "stepUpMfa", stepUp);
}
