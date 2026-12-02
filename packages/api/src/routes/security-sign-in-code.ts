import {
  type SignInPhoneBody,
  type SignInPhoneParams,
  type SignInPhoneView,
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
import {
  alertUserSend,
  codeHeld,
  gateCodeCheck,
  gateCodeSend,
  wrongCodeCounted,
} from "../http/auth-throttle";
import {
  type Enter,
  Refuse,
  register,
  type App,
  type ReqCtx,
} from "../http/context";
import { ApiError } from "../http/errors";
import { CODE_TTL_MS, RESEND_WAIT_MS } from "../security/otp";
import {
  loadSignInChallenges,
  parseSignInHandle,
  signInHandle,
} from "../security/sign-in-code-store";
import type { SmsConnector } from "../security/sms-connector";
import {
  maskPhone,
  sendSmsCode,
  verifySmsCode,
  type VerifyOutcome,
} from "../security/sms-signin-service";

/*
 * Mobile-code sign-in. Three rules shape this file:
 * - A number is a sign-in factor only once its account holder confirms it
 *   from their own signed-in session. IT may propose a number; it cannot
 *   make one active (see putPhone, sendPhoneCode and confirmPhone).
 * - Nothing unauthenticated writes an audit row. A refused send or check
 *   is logged as an operational event, with no person's id in it. The
 *   audit log holds only sends that went out and confirmed changes.
 * - The public send and check answer the same way whether or not the
 *   person exists, and take the same reads and counts either way.
 */

const SENT = "security.sign-in-code-sent";
const VERIFIED = "security.sign-in-code-verified";
const SETTING = "security.sign-in-code-setting";
const PHONE_SET = "security.sign-in-phone-set";
const PHONE_CONFIRMED = "security.sign-in-phone-confirmed";
const PHONE_REFUSED = "security.sign-in-phone-refused";
const PHONE_CLEARED = "security.sign-in-phone-cleared";
/** The operational event for a refused public send or check. */
const REFUSED_LOG = "auth.sign-in-code-refused";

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

/** The answer for a check that cannot succeed. Nothing is written. */
const wrongCode = () => new ApiError("SMS_CODE_WRONG", undefined,
  { attemptsLeft: "0" });

async function readSwitch(tx: Db, companyId: string): Promise<boolean> {
  const rows = await tx.query<{ enabled: boolean }>(
    `SELECT enabled FROM security_sign_in_code_settings
     WHERE company_id = $1`, [companyId]);
  return rows[0]?.enabled ?? false;
}

/** The stored phone row: the sealed number, and when it was confirmed. */
interface PhoneRow {
  phone_enc: string;
  confirmed_at: Date | string | null;
  updated_at: Date | string;
}

async function phoneRow(tx: Db, companyId: string, userId: string):
  Promise<PhoneRow | null> {
  // A cleared row (NULL number) is no phone at all.
  const rows = await tx.query<PhoneRow>(
    `SELECT phone_enc, confirmed_at, updated_at FROM security_sign_in_phones
     WHERE company_id = $1 AND user_id = $2 AND phone_enc IS NOT NULL`,
    [companyId, userId]);
  return rows[0] ?? null;
}

function numberOf(deps: HandlerDeps, companyId: string, userId: string,
  row: PhoneRow): string {
  return deps.keyring.decryptGlobal(phoneAad(companyId, userId),
    row.phone_enc);
}

/**
 * The number a sign-in code may be sent to: only a confirmed one. A number
 * IT proposed, or changed, reads as no phone until the account holder
 * confirms it.
 */
async function activePhone(tx: Db, deps: HandlerDeps, companyId: string,
  userId: string): Promise<string | null> {
  const row = await phoneRow(tx, companyId, userId);
  if (row === null || row.confirmed_at === null) return null;
  return numberOf(deps, companyId, userId, row);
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
 * Whether any company has the switch on. This is the first read of a
 * public send and check: with none on, both answer at once, the same way
 * for every caller. The answer comes from sign_in_code_on_anywhere() (a
 * SECURITY DEFINER function, migration 2147): it returns only that boolean,
 * never a company id.
 */
async function signInOnAnywhere(enter: Enter): Promise<boolean> {
  return enter({ companyId: null, userId: null }, async (tx) => {
    const rows = await tx.query<{ on: boolean }>(
      "SELECT sign_in_code_on_anywhere() AS on");
    return rows[0]?.on === true;
  });
}

/**
 * The send for one person, inside the company's transaction. The advisory
 * lock makes two sends for one person run one after the other, so the
 * resend wait is checked on the latest challenge, not raced past. Every
 * read runs for every caller, in this order, before anything is decided:
 * an unknown person arrives here with a decoy id and takes the same reads.
 * A refusal is logged (no audit row) and answered like a sent code; nothing
 * is texted for it.
 */
async function sendIn(tx: Db, deps: HandlerDeps, companyId: string,
  userId: string): Promise<SmsCodeSendResponse> {
  const at = deps.now().toISOString();
  await tx.query("SELECT pg_advisory_xact_lock(hashtext($1))",
    [`${companyId}:${userId}`]);
  const on = await readSwitch(tx, companyId);
  const phone = await activePhone(tx, deps, companyId, userId);
  const held = await codeHeld(tx, deps, userId);
  const store = await loadSignInChallenges(tx, companyId, { userId });
  if (!on || phone === null || held) {
    const status = !on ? "sms-signin-off"
      : phone === null ? "sms-signin-no-phone" : "too-many-wrong";
    deps.log({ event: REFUSED_LOG, status });
    return decoyAnswer(deps, companyId);
  }
  const sent = await sendSmsCode({ store, connector: deps.signInConnector,
    now: deps.now().getTime() }, { userId, phone, enabledForCompany: true })
    .catch(() => null);
  // A text that did not leave: the spent challenge is kept, as the
  // service intends, and the answer is the same as any refusal.
  if (sent === null) {
    await store.save(tx);
    deps.log({ event: REFUSED_LOG, status: "send-failed" });
    return decoyAnswer(deps, companyId);
  }
  await store.save(tx);
  if (!sent.ok) {
    deps.log({ event: REFUSED_LOG,
      status: sent.code.toLowerCase().replace(/_/g, "-") });
    return decoyAnswer(deps, companyId);
  }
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
 * switch off, no phone, a resend too soon, too many wrong codes) gets the
 * same 200 answer as a sent code, so nothing says whether an account
 * exists. The throttle runs first, before any read or write.
 */
async function sendCode(ctx: ReqCtx<SmsCodeSendRequest>) {
  const { deps, body } = ctx;
  // Counted before any lookup, per address: over it, 429 for everyone
  // alike, so the answer never shows whether the account exists.
  await gateCodeSend(ctx.enter, deps, ctx.clientIp,
    "userId" in body ? body.userId : body.email);
  // No company has the switch on: the answer, with no other work.
  if (!await signInOnAnywhere(ctx.enter)) {
    deps.log({ event: REFUSED_LOG, status: "sms-signin-off" });
    return decoyAnswer(deps, deps.newId());
  }
  const found = await ctx.enter({ companyId: null, userId: null },
    (tx) => findUser(tx, body));
  // An unknown person takes the same path against a decoy id: the same
  // lookups, the same counting, the same reads in the company.
  const personId = found?.id ?? deps.newId();
  // Counted and alerted on under the person's id; nothing is held here.
  await alertUserSend(ctx.enter, deps, personId);
  const memberships = await ctx.enter({ companyId: null,
    userId: personId }, (tx) => membershipsOf(tx, personId));
  const companyId = memberships.length === 1 ? memberships[0]!.companyId
    : deps.newId();
  return ctx.enter({ companyId, userId: personId },
    (tx) => sendIn(tx, deps, companyId, personId));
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
  // A malformed handle, or no company with the switch on, reads as a
  // wrong code. Nothing is read or written past this point.
  if (handle === null || !await signInOnAnywhere(ctx.enter)) {
    throw wrongCode();
  }
  const { companyId, challengeId } = handle;
  const out = await ctx.enter({ companyId, userId: null }, async (tx) => {
    const at = deps.now().toISOString();
    // Row-locked: two checks of one code run one after the other, so
    // each sees the attempts the one before it wrote.
    const store = await loadSignInChallenges(tx, companyId,
      { challengeId, lock: true });
    const stored = store.get(challengeId);
    // An unknown handle (a refused send's, or a made-up one), or a code
    // sent to confirm a number, is wrong. It writes nothing: this path is
    // unauthenticated, so a row per guess would flood the audit log.
    if (stored === undefined || stored.purpose === "confirm") {
      const wrong: VerifyOutcome = { ok: false, code: "SMS_CODE_WRONG",
        attemptsLeft: 0 };
      return wrong;
    }
    const r = verifySmsCode({ store, connector: NO_SEND,
      now: deps.now().getTime() },
    { challengeId, userId: stored.userId, code: body.code });
    await store.save(tx);
    if (r.ok) {
      await hrAudit(tx, { companyId, at, actorUserId: stored.userId,
        action: VERIFIED, entityType: "user", entityId: stored.userId,
        data: { status: statusOf(r), count: r.attemptsLeft } });
    } else {
      // A wrong guess counts against the person across challenges (see
      // wrongCodeCounted), and is logged, not audited.
      if (r.code === "SMS_CODE_WRONG") {
        await wrongCodeCounted(tx, deps, stored.userId);
      }
      deps.log({ event: REFUSED_LOG, status: statusOf(r) });
    }
    return r;
  });
  if (out.ok) return { ok: true, attemptsLeft: out.attemptsLeft };
  // Committed above, so the wrong attempt sticks, then the answer.
  return new Refuse(new ApiError(out.code, undefined,
    { attemptsLeft: String(out.attemptsLeft) }));
}

/**
 * IT proposes a member's sign-in phone (sealed). The number is stored as
 * proposed, but it is not the sign-in factor: that waits for the account
 * holder's confirmation. A changed number switches off a confirmed one
 * until it is confirmed again. Saving the same number keeps its state.
 */
async function putPhone(ctx: ReqCtx<SignInPhoneBody, unknown,
  SignInPhoneParams>) {
  const companyId = ctx.tenant!.companyId;
  const userId = ctx.params.id;
  // The same lock as the sends and the confirmation: a number cannot change
  // between a confirmation's check and its write.
  await ctx.tx.query("SELECT pg_advisory_xact_lock(hashtext($1))",
    [`${companyId}:${userId}`]);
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
  const phone = ctx.body.phone;
  const before = await phoneRow(ctx.tx, companyId, userId);
  const same = before !== null &&
    numberOf(ctx.deps, companyId, userId, before) === phone;
  const wasActive = before !== null && before.confirmed_at !== null;
  const confirmedAt = same && before !== null ? before.confirmed_at : null;
  const sealed = ctx.deps.keyring.encryptGlobal(
    phoneAad(companyId, userId), phone);
  await ctx.tx.query(
    `INSERT INTO security_sign_in_phones
       (company_id, user_id, phone_enc, updated_by, updated_at, confirmed_at)
     VALUES ($1, $2, $3, $4, $5, $6)
     ON CONFLICT (company_id, user_id) DO UPDATE SET
       phone_enc = EXCLUDED.phone_enc,
       updated_by = EXCLUDED.updated_by,
       updated_at = EXCLUDED.updated_at,
       confirmed_at = EXCLUDED.confirmed_at`,
    [companyId, userId, sealed, ctx.user!.id,
      ctx.deps.now().toISOString(), confirmedAt]);
  const status = same ? "unchanged"
    : wasActive ? "off-until-confirmed" : "pending";
  await auditFor(ctx, "sign-in-phone", PHONE_SET, userId, { status });
  return { userId, maskedPhone: maskPhone(phone) };
}

/**
 * IT clears a member's sign-in phone. The sealed number is deleted, so the
 * code method is off for that person until IT proposes a number again and
 * the account holder confirms it. The answer shows the last two digits at
 * most, and the audit row holds no number at all.
 */
async function clearPhone(ctx: ReqCtx<unknown, unknown, SignInPhoneParams>) {
  const companyId = ctx.tenant!.companyId;
  const userId = ctx.params.id;
  await ctx.tx.query("SELECT pg_advisory_xact_lock(hashtext($1))",
    [`${companyId}:${userId}`]);
  const row = await phoneRow(ctx.tx, companyId, userId);
  if (row === null) throw new ApiError("NOT_FOUND");
  const phone = numberOf(ctx.deps, companyId, userId, row);
  // The sealed number is overwritten with NULL: no copy is kept, and a
  // NULL number reads as no phone (see phoneRow).
  await ctx.tx.query(
    `UPDATE security_sign_in_phones
     SET phone_enc = NULL, confirmed_at = NULL, updated_by = $3,
         updated_at = $4
     WHERE company_id = $1 AND user_id = $2`,
    [companyId, userId, ctx.user!.id, ctx.deps.now().toISOString()]);
  await auditFor(ctx, "sign-in-phone", PHONE_CLEARED, userId, {});
  const view: SignInPhoneView = { userId, maskedPhone: lastTwo(phone) };
  return view;
}

/** The last two digits of a number, with the rest hidden. */
function lastTwo(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  return "*".repeat(Math.max(0, digits.length - 2)) + digits.slice(-2);
}

/**
 * The account holder asks for a confirmation code, sent to the number IT
 * proposed. Their own signed-in session only: the number is read from
 * their own row, never from the request.
 */
async function sendPhoneCode(ctx: ReqCtx) {
  const { deps, tx } = ctx;
  const companyId = ctx.tenant!.companyId;
  const userId = ctx.user!.id;
  await tx.query("SELECT pg_advisory_xact_lock(hashtext($1))",
    [`${companyId}:${userId}`]);
  const row = await phoneRow(tx, companyId, userId);
  if (row === null || row.confirmed_at !== null) {
    throw new ApiError("NOT_FOUND");
  }
  const phone = numberOf(deps, companyId, userId, row);
  const store = await loadSignInChallenges(tx, companyId, { userId });
  // A connector failure propagates: the transaction then commits nothing,
  // so no challenge is kept for a text that did not leave.
  const sent = await sendSmsCode({ store, connector: deps.signInConnector,
    now: deps.now().getTime() }, { userId, phone, enabledForCompany: true,
    purpose: "confirm" });
  await store.save(tx);
  if (!sent.ok) throw new ApiError(sent.code);
  return {
    challengeId: signInHandle(deps.keyring, companyId, sent.challengeId),
    resendAfterSeconds: sent.resendAfterSeconds,
    expiresInSeconds: sent.expiresInSeconds,
  };
}

/**
 * The account holder enters the code sent to the proposed number. It must
 * be a confirmation code issued to them, after the number was last set, so
 * a code for a number IT has since replaced cannot confirm the new one.
 * On success the number becomes the sign-in factor.
 */
async function confirmPhone(ctx: ReqCtx<SmsCodeVerifyRequest>) {
  const { deps, body, tx } = ctx;
  const companyId = ctx.tenant!.companyId;
  const userId = ctx.user!.id;
  const handle = parseSignInHandle(deps.keyring, body.challengeId);
  if (handle === null || handle.companyId !== companyId) throw wrongCode();
  await tx.query("SELECT pg_advisory_xact_lock(hashtext($1))",
    [`${companyId}:${userId}`]);
  const store = await loadSignInChallenges(tx, companyId,
    { challengeId: handle.challengeId, lock: true });
  const stored = store.get(handle.challengeId);
  const row = await phoneRow(tx, companyId, userId);
  const bound = stored !== undefined && stored.userId === userId &&
    stored.purpose === "confirm" && row !== null &&
    row.confirmed_at === null &&
    stored.issuedAt >= new Date(row.updated_at).getTime();
  if (!bound || row === null) throw wrongCode();
  const r = verifySmsCode({ store, connector: NO_SEND,
    now: deps.now().getTime() },
  { challengeId: handle.challengeId, userId, code: body.code });
  await store.save(tx);
  if (!r.ok) {
    return new Refuse(new ApiError(r.code, undefined,
      { attemptsLeft: String(r.attemptsLeft) }));
  }
  // Bound to the number that was checked, so a replacement cannot be
  // confirmed, even if the lock above were ever dropped.
  const set = await tx.query(
    `UPDATE security_sign_in_phones SET confirmed_at = $3
     WHERE company_id = $1 AND user_id = $2 AND phone_enc = $4
       AND confirmed_at IS NULL
     RETURNING user_id`,
    [companyId, userId, deps.now().toISOString(), row.phone_enc]);
  if (set.length !== 1) throw wrongCode();
  await auditFor(ctx, "sign-in-phone", PHONE_CONFIRMED, userId, {});
  const view: SignInPhoneView = { userId,
    maskedPhone: maskPhone(numberOf(deps, companyId, userId, row)) };
  return view;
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
  register(app, deps, "clearSignInPhone", clearPhone);
  register(app, deps, "sendSignInPhoneCode", sendPhoneCode);
  register(app, deps, "confirmSignInPhone", confirmPhone);
}
