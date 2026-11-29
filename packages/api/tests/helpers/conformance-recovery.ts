import { base32Decode, totpCode } from "../../src/auth/totp";
import type { Hitter } from "./api-flow";
import { PASSWORD, makeApp } from "./test-app";

type Ctx = Awaited<ReturnType<typeof makeApp>>;
const NEW_PASSWORD = "a different long passphrase";

/** A member with an authenticator and a full session (code just used). */
async function member(ctx: Ctx, hit: Hitter, owner: string, c: string,
  email: string) {
  const inv = await hit("inviteUser", owner, c, {}, { email,
    role: "employee" });
  const acc = await hit("acceptInvite", null, null, {}, { setupToken:
    inv.body.setupToken, password: PASSWORD, displayName: "Recovery" });
  const e = await hit("enrolMfa", acc.body.token, null, {},
    { password: PASSWORD });
  const secret = base32Decode(e.body.secret);
  const code = () => totpCode(secret, Math.floor(ctx.clock.now.getTime()
    / 1000));
  await hit("confirmMfa", acc.body.token, null, {}, { code: code(),
    password: PASSWORD });
  ctx.clock.advance(30_000);
  const l = await hit("login", null, null, {}, { email, password: PASSWORD,
    totp: code() });
  return { token: l.body.token as string, userId: acc.body.user.id as string,
    email };
}

/**
 * One call to each account recovery route (LEDGER 24br): codes, a
 * password change, a limited session recovering the second step, an
 * owner reset, a password reset by email, and sign out everywhere.
 */
export async function recoveryFlow(ctx: Ctx, hit: Hitter, owner: string,
  c: string): Promise<void> {
  const a = await member(ctx, hit, owner, c, "rec-a@example.com");
  const codes = await hit("issueRecoveryCodes", a.token, null, {},
    { password: PASSWORD });
  await hit("changePassword", a.token, null, {}, { currentPassword:
    PASSWORD, newPassword: NEW_PASSWORD });
  const limited = await hit("login", null, null, {},
    { email: a.email, password: NEW_PASSWORD });
  await hit("recoverMfa", limited.body.token, null, {}, { password:
    NEW_PASSWORD, recoveryCode: codes.body.codes[0] });
  await hit("signOutEverywhere", limited.body.token, null, {},
    { password: NEW_PASSWORD });

  const b = await member(ctx, hit, owner, c, "rec-b@example.com");
  await hit("resetUserMfa", owner, c, { id: b.userId });

  await hit("requestPasswordReset", null, null, {},
    { email: "rec-b@example.com" });
  await new Promise((r) => setTimeout(r, 20));
  const text = ctx.fakes.outbox.email.at(-1)!.text;
  const token = /[A-Za-z0-9_-]{43}/.exec(text)![0];
  await hit("confirmPasswordReset", null, null, {},
    { token, newPassword: NEW_PASSWORD });
}
