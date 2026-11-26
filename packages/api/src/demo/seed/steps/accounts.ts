import { base32Decode, totpCode } from "../../../auth/totp";
import { DEMO_COMPANY_ID } from "../../reset";
import {
  DEMO_PASSWORD,
  loginEmail,
  tokenOf,
  type LoginName,
  type SeedCtx,
  type SeedStep,
} from "../context";

const codeAt = (secret: string, at: Date) =>
  totpCode(base32Decode(secret), Math.floor(at.getTime() / 1000));

/** A fresh session; with TOTP when the login has MFA (new 30 s step). */
export async function signIn(ctx: SeedCtx, n: LoginName): Promise<string> {
  const secret = ctx.logins[n]?.totpSecret ?? null;
  const body: Record<string, string> = { email: loginEmail(n),
    password: DEMO_PASSWORD };
  if (secret !== null) {
    ctx.clock.set(new Date(ctx.clock.now.getTime() + 31_000)
      .toISOString());
    body.totp = codeAt(secret, ctx.clock.now);
  }
  const r = await ctx.api.call("login", null, null, { body });
  ctx.tokens[n] = r.token;
  return r.token;
}

/** Enrol and confirm TOTP, then sign in again with a code. */
export async function enrolMfa(ctx: SeedCtx, n: LoginName): Promise<void> {
  const t = tokenOf(ctx, n);
  const e = await ctx.api.call("enrolMfa", t, null,
    { body: { password: DEMO_PASSWORD } });
  await ctx.api.call("confirmMfa", t, null, { body: {
    code: codeAt(e.secret, ctx.clock.now), password: DEMO_PASSWORD } });
  ctx.logins[n]!.totpSecret = e.secret;
  await signIn(ctx, n);
}

async function signup(ctx: SeedCtx): Promise<void> {
  const r = await ctx.api.call("signup", null, null, { body: {
    companyName: ctx.demo.company.name, email: loginEmail("owner"),
    password: DEMO_PASSWORD, displayName: "Demo Owner" } });
  ctx.company = r.memberships[0].companyId;
  if (ctx.company !== DEMO_COMPANY_ID) {
    // demo-reset recognises the demo database by this id.
    throw new Error(`demo company id ${ctx.company} is not the seeded id`);
  }
  ctx.tokens.owner = r.token;
  ctx.logins.owner = { name: "owner", email: loginEmail("owner"),
    role: "owner", userId: r.user.id, employeeId: null,
    totpSecret: null };
  ctx.ids.set(ctx.demo.company.id, ctx.company);
}

/** Sign-up, the owner's MFA and the company's WPS settings. */
export const accountsStep: SeedStep = {
  name: "accounts", at: "2026-09-01T05:00:00.000Z",
  async run(ctx) {
    await signup(ctx);
    await enrolMfa(ctx, "owner");
    const c = ctx.demo.company;
    await ctx.api.call("updateCompany", tokenOf(ctx, "owner"), ctx.company,
      { body: { nameAr: c.nameAr, wps: { employerId: c.employerId,
        bankRoutingCode: c.bankRoutingCode } } });
  },
};
