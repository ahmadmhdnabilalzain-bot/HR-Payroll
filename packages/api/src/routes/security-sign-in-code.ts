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
  loadSignInChallenges,
  parseSignInHandle,
  signInHandle,
} from "../security/sign-in-code-store";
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
 * The send, inside the company's transaction. A refusal is written to
 * the audit and returned as an error (the caller commits, then answers).
 * The answer is the handle, the masked number and the two clocks; the
 * code goes only into the demo outbox.
 */
async function sendIn(tx: Db, deps: HandlerDeps, companyId: string,
  userId: string): Promise<ApiError | SmsCodeSendResponse> {
  const at = deps.now().toISOString();
  const refuse = async (status: string, error: ApiError) => {
    await hrAudit(tx, { companyId, at, actorUserId: userId,
      action: REFUSED, entityType: "user", entityId: userId,
      data: { status } });
    return error;
  };
  if (!await readSwitch(tx, companyId)) {
    return refuse("sms-signin-off", new ApiError("SMS_SIGNIN_OFF"));
  }
  const phone = await readPhone(tx, deps, companyId, userId);
  if (phone === null) {
    return refuse("sms-signin-no-phone",
      new ApiError("SMS_SIGNIN_NO_PHONE"));
  }
  const store = await loadSignInChallenges(tx, companyId, { userId });
  const sent = await sendSmsCode({ store, connector: signInDemoOutbox,
    now: deps.now().getTime() }, { userId, phone, enabledForCompany: true })
    .catch(async () => null);
  if (sent === null) {
    // The text did not leave: the spent challenge is kept, as the service
    // intends, then the refusal is answered.
    await store.save(tx);
    return refuse("send-failed", new ApiError("INTERNAL"));
  }
  if (!sent.ok) {
    await store.save(tx);
    const detail = sent.resendAfterSeconds === undefined ? undefined
      : { resendAfterSeconds: String(sent.resendAfterSeconds) };
    return refuse(sent.code.toLowerCase().replace(/_/g, "-"),
      new ApiError(sent.code, undefined, detail));
  }
  await store.save(tx);
  await hrAudit(tx, { companyId, at, actorUserId: userId, action: SENT,
    entityType: "user", entityId: userId, data: {} });
  return {
    challengeId: signInHandle(companyId, sent.challengeId),
    sentTo: sent.sentTo,
    resendAfterSeconds: sent.resendAfterSeconds,
    expiresInSeconds: sent.expiresInSeconds,
  };
}

/**
 * Asks for a code. Unknown people, and people in other than one company,
 * read as the switch being off: no hint whether an account exists.
 */
async function sendCode(ctx: ReqCtx<SmsCodeSendRequest>) {
  const { deps, body } = ctx;
  const user = await ctx.enter({ companyId: null, userId: null },
    (tx) => findUser(tx, body));
  if (user === null) throw new ApiError("SMS_SIGNIN_OFF");
  const memberships = await ctx.enter({ companyId: null,
    userId: user.id }, (tx) => membershipsOf(tx, user.id));
  if (memberships.length !== 1) throw new ApiError("SMS_SIGNIN_OFF");
  const companyId = memberships[0]!.companyId;
  const out = await ctx.enter({ companyId, userId: user.id },
    (tx) => sendIn(tx, deps, companyId, user.id));
  // Committed above, so any refusal is on record, then answered.
  return out instanceof ApiError ? new Refuse(out) : out;
}

/**
 * The person's code. The public route has no user to check against, so
 * the challenge's own user is the one checked; the handle is random and
 * the company is in it so the row can be read under tenant rules.
 */
async function verifyCode(ctx: ReqCtx<SmsCodeVerifyRequest>) {
  const { deps, body } = ctx;
  const handle = parseSignInHandle(body.challengeId);
  // No company, so nothing to audit: a malformed handle reads as wrong.
  if (handle === null) {
    throw new ApiError("SMS_CODE_WRONG", undefined,
      { attemptsLeft: "0" });
  }
  const { companyId, challengeId } = handle;
  const out = await ctx.enter({ companyId, userId: null }, async (tx) => {
    const at = deps.now().toISOString();
    const store = await loadSignInChallenges(tx, companyId,
      { challengeId });
    const stored = store.get(challengeId);
    if (stored === undefined) {
      await hrAudit(tx, { companyId, at, actorUserId: null,
        action: VERIFIED, entityType: "sign-in-code", entityId: null,
        data: { status: "wrong", count: 0 } });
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
  if (member.length === 0) throw new ApiError("NOT_FOUND");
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
