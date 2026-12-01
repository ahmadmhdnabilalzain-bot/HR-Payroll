import { withTenant } from "../../src/db/tenant";
import { issueCode, RESEND_WAIT_MS } from "../../src/security/otp";
import {
  loadSignInChallenges,
  signInHandle,
} from "../../src/security/sign-in-code-store";
import { itSeat } from "./conformance-monitor";
import { mfaToken, type Hitter } from "./api-flow";
import { call, PASSWORD, type makeApp } from "./test-app";

type Ctx = Awaited<ReturnType<typeof makeApp>>;

/**
 * A challenge written straight to the table, as a send would have, so
 * a test can check a code it knows. Returns the handle the person would
 * be given and the code that would have been texted.
 */
export async function seedSignInChallenge(ctx: Ctx, companyId: string,
  userId: string): Promise<{ handle: string; code: string }> {
  const { code, challenge } = issueCode(ctx.clock.now.getTime());
  await withTenant(ctx.deps.db, { companyId, userId: null }, async (tx) => {
    // A send only happens with the company's switch on, so the switch is
    // on here too: a check with it off is refused before it reads anything.
    await tx.query(`INSERT INTO security_sign_in_code_settings
        (company_id, enabled) VALUES ($1, true)
       ON CONFLICT (company_id) DO UPDATE SET enabled = true`, [companyId]);
    const store = await loadSignInChallenges(tx, companyId, { userId });
    store.put({ ...challenge, userId });
    await store.save(tx);
  });
  return { handle: signInHandle(ctx.deps.keyring, companyId, challenge.id),
    code };
}

/**
 * Happy-path calls for the mobile-code sign-in routes (conformance). Its
 * own company, with an IT seat. The switch is off first, so a send is
 * refused; then on, with a sign-in phone, so the send succeeds and the
 * code (from the demo outbox) checks out.
 */
export async function securitySignInCodeFlow(ctx: Ctx, hit: Hitter):
  Promise<void> {
  const email = "sign-in-flow@example.com";
  const su = await hit("signup", null, null, {}, { companyName: "Sign-in " +
    "Flow LLC", email, password: PASSWORD, displayName: "Owner" });
  const c = su.body.memberships[0].companyId as string;
  const userId = su.body.user.id as string;
  const owner = await mfaToken(ctx, hit, su.body.token, email);
  const it = await itSeat(ctx, hit, owner, c, "it-sign-in-flow@example.com");
  const phone = "+971501000201";
  await hit("putSignInPhone", it, c, { id: userId }, { phone });
  // The account holder confirms the number from their own session, through
  // the recorded calls, so the whole-API walk sees both routes succeed.
  await confirmOwnPhone(ctx, hit, owner, c, phone);
  // The confirmation text counts toward the resend wait, as it would for a
  // person: they wait it out before asking for a sign-in code, or the send
  // is answered as held and nothing is texted.
  ctx.clock.advance(RESEND_WAIT_MS + 1_000);
  await hit("getSignInCodeSettings", owner, c);
  await hit("putSignInCodeSettings", it, c, {}, { enabled: false });
  // Refused while the switch is off: nothing is sent.
  await hit("sendSignInCode", null, null, {}, { userId });
  await hit("putSignInCodeSettings", it, c, {}, { enabled: true });
  const sent = await hit("sendSignInCode", null, null, {}, { userId });
  const code = ctx.sms.lastCodeFor(phone);
  if (code === null) throw new Error("no sign-in text in the outbox");
  await hit("verifySignInCode", null, null, {}, { challengeId:
    sent.body.challengeId, code });
  // IT clears the number once the person has signed in: the code method
  // is then off for them until IT proposes a number and they confirm it.
  await hit("clearSignInPhone", it, c, { id: userId });
}

/**
 * The account holder confirms a number IT proposed: their own signed-in
 * session asks for a code, and the code from the test connector confirms
 * the number. Until this runs, a proposed number is not a sign-in factor.
 */
export async function confirmSignInPhone(ctx: Ctx, token: string,
  companyId: string, phone: string): Promise<void> {
  const asked = await call(ctx.app, token, companyId, "POST",
    "/v1/me/sign-in-phone/code");
  if (asked.status !== 200) {
    throw new Error(`confirm asked: ${asked.status} ${asked.text}`);
  }
  const code = ctx.sms.lastCodeFor(phone);
  if (code === null) throw new Error("no confirmation text in the outbox");
  const done = await call(ctx.app, token, companyId, "POST",
    "/v1/me/sign-in-phone/confirm", { challengeId: asked.body.challengeId,
      code });
  if (done.status !== 200) {
    throw new Error(`confirm: ${done.status} ${done.text}`);
  }
}

/**
 * The same confirmation as confirmSignInPhone, through the recorder, so
 * the calls are counted as happy-path calls for their routes.
 */
async function confirmOwnPhone(ctx: Ctx, hit: Hitter, token: string,
  companyId: string, phone: string): Promise<void> {
  const asked = await hit("sendSignInPhoneCode", token, companyId);
  if (asked.status !== 200) {
    throw new Error(`confirm asked: ${asked.status} ${asked.text}`);
  }
  const code = ctx.sms.lastCodeFor(phone);
  if (code === null) throw new Error("no confirmation text in the outbox");
  const done = await hit("confirmSignInPhone", token, companyId, {},
    { challengeId: asked.body.challengeId, code });
  if (done.status !== 200) {
    throw new Error(`confirm: ${done.status} ${done.text}`);
  }
}
