import { base32Decode, totpCode } from "../../src/auth/totp";
import { withTenant } from "../../src/db/tenant";
import type { makeApp } from "./test-app";

type Ctx = Awaited<ReturnType<typeof makeApp>>;

/**
 * A fresh authenticator code for a user who enrolled in a test, read
 * from the stored secret. The clock moves on 30 seconds first, so the
 * code is never one a sign-in already used.
 */
export async function totpCodeFor(ctx: Ctx, email: string)
  : Promise<string> {
  const [u] = await withTenant(ctx.deps.db, { companyId: null,
    userId: null }, (tx) => tx.query<{ id: string; enc: string }>(
    "SELECT id, mfa_secret_enc AS enc FROM users WHERE lower(email) = " +
    "lower($1)", [email]));
  if (u === undefined) throw new Error("no such user");
  ctx.clock.advance(30_000);
  const secret = base32Decode(ctx.deps.keyring.decryptGlobal(
    `users:mfa_secret:${u.id}`, u.enc));
  return totpCode(secret, Math.floor(ctx.clock.now.getTime() / 1000));
}
