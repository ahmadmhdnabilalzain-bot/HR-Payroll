import {
  type SignInPhoneBody,
  type SignInPhoneParams,
  type SmsCodeSendRequest,
  type SmsCodeSendResponse,
  type SmsCodeVerifyRequest,
  type SmsSignInSettings,
} from "@payroll/contract";
import { membershipsOf, userByEmail, userById } from "../auth/accounts";
import { auditFor, hrAudit } from "../audit/hr-audit";
import type { Db } from "../db/db";
import { UUID } from "../db/tenant";
import type { AppDeps, HandlerDeps } from "../deps";
import { Refuse, register, type App, type ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import {
  CODE_TTL_MS,
  RESEND_WAIT_MS,
} from "../security/otp";
import {
  loadSignInChallenges,
  parseSignInHandle,
  signInHandle,
} from "../security/sign-in-code-store";
import {
  gateCodeCheck,
  gateCodeSend,
  holdUserSend,
} from "../http/auth-throttle";
import { DemoSmsConnector, type SmsConnector } from "../security/sms-connector";
import {
  maskPhone,
  sendSmsCode,
  verifySmsCode,
  type VerifyOutcome,
} from "../security/sms-signin-service";

const REFUSED = "security.sign-in-code-refused";
const SENT = "security.sign-in-code-sent";
const VERIFIED = "security.sign-in-code-verified";
const SETTING = "security.sign-in-code-setting";
const PHONE_SET = "security.sign-in-phone-set";
const PHONE_REFUSED = "security.sign-in-phone-refused";

/**
 * The demo connector for sign-in texts. Nothing leaves the process: each
 * text is kept in this outbox, which tests read to get the code.
 */
export const signInDemoOutbox = new DemoSmsConnector();

/**
 * Verify never sends a text. The connector is here only because the
 * service asks for one; calling it would be a bug, so it refuses.
 */
const NO_SEND: SmsConnector = {
  send: () => Promise.reject(new Error("verify never sends a text")),
};

/** The phone is sealed per company and person: a copy cannot be moved. */
function phoneAad(companyId: string, userId: string): string {
  return `sign-in-phone:${companyId}:${userId}`;
}

async function readSwitch(tx: Db, companyId: string): Promise<boolean> {
  const rows = await tx.query<{ enabled: boolean }>(
    `SELECT enabled FROM security_sign_in_code_settings
     WHERE company_id = $1`, [companyId]);
  return rows[0]?.enabled ?? false;
}

async function readPhone(tx: Db, deps: HandlerDeps, companyId: string,
  userId: string): Promise<string | null> {
  const rows = await tx.query<{ phone_enc: string }>(
    `SELECT phone_enc FROM security_sign_in_phones
     WHERE company_id = $1 AND user_id = $2`, [companyId, userId]);
  const row = rows[0];
  if (row === undefined) return null;
  return deps.keyring.decryptGlobal(phoneAad(companyId, userId),
    row.phone_enc);
}

/** The audit word for a verify answer (allowlisted as `status`). */
function statusOf(r: VerifyOutcome): string {
  if (r.ok) return "ok";
  if (r.code === "SMS_CODE_EXPIRED") return "expired";
  if (r.code === "SMS_CODE_LOCKED") return "locked";
  return "wrong";
}

/**
 * The person's account, by user id or by the email on it. Null when
 * there is none, or when it is a service account.
 */
async function findUser(tx: Db, body: SmsCodeSendRequest) {
  const u = "userId" in body
    ? (UUID.test(body.userId) ? await userById(tx, body.userId) : null)
    : await userByEmail(tx, body.email);
  return u === null || u.kind === "service" ? null : u;
}

/**
 * The answer to every refusal of a send: the same shape as a sent code,
 * with a random handle that was never stored, so checking it reads as
 * a wrong code. The two clocks are the ones a real send starts with.
 */
function decoyAnswer(deps: HandlerDeps, companyId: string):
  SmsCodeSendResponse {
  const id = Buffer.from(deps.randomBytes(16)).toString("base64url");
  return {
    challengeId: signInHandle(deps.keyring, companyId, id),
    resendAfterSeconds: Math.ceil(RESEND_WAIT_MS / 1000),
    expiresInSeconds: Math.ceil(CODE_TTL_MS / 1000),
  };
}

/**
 * The send, inside the company's transaction. The advisory lock makes two
 * sends for one person run one after the other, so the resend wait is
 * checked on the latest challenge, not raced past. A refusal is audited
 * (its code, lower-cased) and answered like a sent code; nothing is
 * texted for it.
 */
async function sendIn(tx: Db, deps: HandlerDeps, companyId: string,
  userId: string): Promise<SmsCodeSendResponse> {
  const at = deps.now().toISOString();
  await tx.query("SELECT pg_advisory_xact_lock(hashtext($1))",
    [`${companyId}:${userId}`]);
  const refuse = async (status: string) => {
    await hrAudit(tx, { companyId, at, actorUserId: userId,
      action: REFUSED, entityType: "user", entityId: userId,
      data: { status } });
    return decoyAnswer(deps, companyId);
  };
  if (!await readSwitch(tx, companyId)) return refuse("sms-signin-off");
  const phone = await readPhone(tx, deps, companyId, userId);
  if (phone === null) return refuse("sms-signin-no-phone");
  const store = await loadSignInChallenges(tx, companyId, { userId });
  const sent = await sendSmsCode({ store, connector: signInDemoOutbox,
    now: deps.now().getTime() }, { userId, phone, enabledForCompany: true })
    .catch(() => null);
  // A text that did not leave: the spent challenge is kept, as the
  // service intends, and the answer is the same as any refusal.
  if (sent === null) {
    await store.save(tx);
    return refuse("send-failed");
  }
  await store.save(tx);
  if (!sent.ok) return refuse(sent.code.toLowerCase().replace(/_/g, "-"));
  await hrAudit(tx, { companyId, at, actorUserId: userId, action: SENT,
    entityType: "user", entityId: userId, data: {} });
  return {
    challengeId: signInHandle(deps.keyring, companyId, sent.challengeId),
    resendAfterSeconds: sent.resendAfterSeconds,
    expiresInSeconds: sent.expiresInSeconds,
  };
}

/**
 * Asks for a code. Every refusal (no account, more than one company, the
 * switch off, no phone, a resend too soon) gets the same 200 answer as a
 * sent code, so nothing says whether an account exists. Only the refusals
 * with a company are audited: an account-less one has no company to write to.
 */
async function sendCode(ctx: ReqCtx<SmsCodeSendRequest>) {
  const { deps, body } = ctx;
  // Counted before any lookup, per address: over it, 429 for everyone
  // alike, so the answer never shows whether the account exists.
  await gateCodeSend(ctx.enter, deps, ctx.clientIp,
    "userId" in body ? body.userId : body.email);
  const user = await ctx.enter({ companyId: null, userId: null },
    (tx) => findUser(tx, body));
  if (user === null) return decoyAnswer(deps, deps.newId());
  // Counted under the person's id, after the lookup. Held sends get the
  // refusal answer, the same as an unknown account.
  if (await holdUserSend(ctx.enter, deps, user.id)) {
    return decoyAnswer(deps, deps.newId());
  }
  const memberships = await ctx.enter({ companyId: null,
    userId: user.id }, (tx) => membershipsOf(tx, user.id));
  if (memberships.length !== 1) return decoyAnswer(deps, deps.newId());
  const companyId = memberships[0]!.companyId;
  return ctx.enter({ companyId, userId: user.id },
    (tx) => sendIn(tx, deps, companyId, user.id));
}

/**
 * The person's code. The public route has no user to check against, so
 * the challenge's own user is the one checked; the handle is random and
 * the company is in it so the row can be read under tenant rules.
 */
async function verifyCode(ctx: ReqCtx<SmsCodeVerifyRequest>) {
  const { deps, body } = ctx;
  await gateCodeCheck(ctx.enter, deps, ctx.clientIp);
  const handle = parseSignInHandle(deps.keyring, body.challengeId);
  // No company, so nothing to audit: a malformed handle reads as wrong.
  if (handle === null) {
    throw new ApiError("SMS_CODE_WRONG", undefined,
      { attemptsLeft: "0" });
  }
  const { companyId, challengeId } = handle;
  const out = await ctx.enter({ companyId, userId: null }, async (tx) => {
    const at = deps.now().toISOString();
    // Row-locked: two checks of one code run one after the other, so
    // each sees the attempts the one before it wrote.
    const store = await loadSignInChallenges(tx, companyId,
      { challengeId, lock: true });
    const stored = store.get(challengeId);
    // An unknown handle (a refused send's, or a made-up one) is wrong; it
    // has no person. It writes no audit row: this path is unauthenticated,
    // so a row per guess would let anyone flood the company's audit log.
    // The IP gate and the route's rate limit bound it instead.
    if (stored === undefined) {
      const wrong: VerifyOutcome = { ok: false, code: "SMS_CODE_WRONG",
        attemptsLeft: 0 };
      return wrong;
    }
    const r = verifySmsCode({ store, connector: NO_SEND,
      now: deps.now().getTime() },
    { challengeId, userId: stored.userId, code: body.code });
    await store.save(tx);
    await hrAudit(tx, { companyId, at, actorUserId: stored.userId,
      action: VERIFIED, entityType: "user", entityId: stored.userId,
      data: { status: statusOf(r), count: r.attemptsLeft } });
    return r;
  });
  if (out.ok) return { ok: true, attemptsLeft: out.attemptsLeft };
  // Committed above, so the wrong attempt sticks, then the answer.
  return new Refuse(new ApiError(out.code, undefined,
    { attemptsLeft: String(out.attemptsLeft) }));
}

/** Sets a member's sign-in phone (sealed). IT only, by the contract. */
async function putPhone(ctx: ReqCtx<SignInPhoneBody, unknown,
  SignInPhoneParams>) {
  const companyId = ctx.tenant!.companyId;
  const userId = ctx.params.id;
  const member = await ctx.tx.query(
    `SELECT 1 FROM memberships
     WHERE company_id = $1 AND user_id = $2 AND revoked_at IS NULL`,
    [companyId, userId]);
  if (member.length === 0) {
    // The entity is a uuid column: a non-uuid id is audited on the company.
    await auditFor(ctx, "sign-in-phone", PHONE_REFUSED,
      UUID.test(userId) ? userId : companyId,
      { errorCode: "NOT_FOUND" });
    return new Refuse(new ApiError("NOT_FOUND"));
  }
  const sealed = ctx.deps.keyring.encryptGlobal(
    phoneAad(companyId, userId), ctx.body.phone);
  await ctx.tx.query(
    `INSERT INTO security_sign_in_phones
       (company_id, user_id, phone_enc, updated_by, updated_at)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (company_id, user_id) DO UPDATE SET
       phone_enc = EXCLUDED.phone_enc,
       updated_by = EXCLUDED.updated_by,
       updated_at = EXCLUDED.updated_at`,
    [companyId, userId, sealed, ctx.user!.id,
      ctx.deps.now().toISOString()]);
  await auditFor(ctx, "sign-in-phone", PHONE_SET, userId, {});
  return { userId, maskedPhone: maskPhone(ctx.body.phone) };
}

async function getSwitch(ctx: ReqCtx) {
  return { enabled: await readSwitch(ctx.tx, ctx.tenant!.companyId) };
}

async function putSwitch(ctx: ReqCtx<SmsSignInSettings>) {
  const companyId = ctx.tenant!.companyId;
  await ctx.tx.query(
    `INSERT INTO security_sign_in_code_settings (company_id, enabled)
     VALUES ($1, $2)
     ON CONFLICT (company_id) DO UPDATE SET enabled = EXCLUDED.enabled`,
    [companyId, ctx.body.enabled]);
  await auditFor(ctx, "sign-in-code-settings", SETTING, companyId,
    { status: ctx.body.enabled ? "on" : "off" });
  return { enabled: ctx.body.enabled };
}

/** Registers the sign-in code routes (send, verify, settings, phone). */
export function registerSignInCodeRoutes(app: App, deps: AppDeps): void {
  register(app, deps, "sendSignInCode", sendCode);
  register(app, deps, "verifySignInCode", verifyCode);
  register(app, deps, "getSignInCodeSettings", getSwitch);
  register(app, deps, "putSignInCodeSettings", putSwitch);
  register(app, deps, "putSignInPhone", putPhone);
}
