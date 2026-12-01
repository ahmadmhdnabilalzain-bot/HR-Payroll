import { withTenant } from "../../src/db/tenant";
import { signInDemoOutbox } from "../../src/routes/security-sign-in-code";
import { issueCode } from "../../src/security/otp";
import {
  loadSignInChallenges,
  signInHandle,
} from "../../src/security/sign-in-code-store";
import { itSeat } from "./conformance-monitor";
import { mfaToken, type Hitter } from "./api-flow";
import { PASSWORD, type makeApp } from "./test-app";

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
  await hit("getSignInCodeSettings", owner, c);
  await hit("putSignInCodeSettings", it, c, {}, { enabled: false });
  // Refused while the switch is off: nothing is sent.
  await hit("sendSignInCode", null, null, {}, { userId });
  await hit("putSignInCodeSettings", it, c, {}, { enabled: true });
  const sent = await hit("sendSignInCode", null, null, {}, { userId });
  const code = signInDemoOutbox.lastCodeFor(phone);
  if (code === null) throw new Error("no sign-in text in the outbox");
  await hit("verifySignInCode", null, null, {}, { challengeId:
    sent.body.challengeId, code });
}
