import { describe, expect, it } from "vitest";
import { withTenant } from "../src/db/tenant";
import { member, seedCompany, type Seeded } from "./helpers/seed";
import type { FakeOidc } from "./helpers/fake-oidc";
import {
  call,
  enableMfa,
  makeApp,
  PASSWORD,
  signup,
  type Res,
} from "./helpers/test-app";

/**
 * The sign-in network list gates sign-in itself. A session is created
 * only when the caller's address passes the list of a company the person
 * belongs to. Each entry point below is tested: password sign-in, SSO
 * completion and accepting an invite. Each refusal case fails if the gate
 * is removed. The sign-in code verify route creates no session (it answers
 * only ok or a wrong code), so it has no gate to test.
 */
type Ctx = Awaited<ReturnType<typeof makeApp>>;
const LIST = "/v1/security/ip-allow-list";
const HOUR = 60 * 60_000;
const INSIDE = "10.20.0.5";
const OUTSIDE = "10.30.0.5";
const HEAD = [{ cidr: "10.20.0.0/24", label: "Head" }];
const from = (ip: string | null) =>
  (ip === null ? {} : { "x-forwarded-for": ip });
const oidcOf = (ctx: Ctx) => ctx.deps.channels.oidc as FakeOidc;
let n = 0;

async function sessionCount(ctx: Ctx): Promise<number> {
  const [r] = await withTenant(ctx.deps.db, { companyId: null, userId: null },
    (tx) => tx.query<{ n: number }>(
      "SELECT count(*)::int AS n FROM sessions"));
  return r!.n;
}

async function refusalRows(ctx: Ctx, companyId: string): Promise<number> {
  const rows = await withTenant(ctx.deps.db, { companyId, userId: null },
    (tx) => tx.query<{ action: string }>(
      "SELECT action FROM audit_events WHERE company_id = $1 AND " +
      "action = 'security.ip-refused'", [companyId]));
  return rows.length;
}

function password(ctx: Ctx, email: string, ip: string | null,
  pw = PASSWORD): Promise<Res> {
  return call(ctx.app, null, null, "POST", "/v1/auth/login",
    { email, password: pw }, from(ip));
}

/** An IT seat, made while the list is still off (member() signs in). */
async function itSeat(ctx: Ctx, s: Seeded, email: string) {
  const it = await member(ctx, s.owner, s.companyId, email, "manager");
  await withTenant(ctx.deps.db, { companyId: s.companyId, userId: null },
    (tx) => tx.query("UPDATE memberships SET role = 'it' WHERE " +
      "company_id = $1 AND user_id = $2", [s.companyId, it.userId]));
  return it;
}

/**
 * A person invited and accepted, with no second step set up, so a password
 * sign-in gives a full session. The invite is made from the company's
 * owner, before any list is on.
 */
async function invited(ctx: Ctx, s: Seeded, email: string, role: string) {
  const inv = await call(ctx.app, s.owner.token, s.companyId, "POST",
    "/v1/users/invite", { email, role });
  expect(inv.status, inv.text).toBe(201);
  const acc = await call(ctx.app, null, null, "POST",
    "/v1/auth/accept-invite", { setupToken: inv.body.setupToken,
      password: PASSWORD, displayName: role });
  expect(acc.status, acc.text).toBe(200);
  return { email, token: acc.body.token as string };
}

/** Switches the list on from inside the range. */
async function listOn(ctx: Ctx, s: Seeded, it: { token: string },
  entries = HEAD) {
  const r = await call(ctx.app, it.token, s.companyId, "PUT", LIST,
    { enabled: true, entries }, from(INSIDE));
  expect(r.status, r.text).toBe(200);
}

describe("password sign-in is gated by the network list", () => {
  it("refuses the right password from outside, with no session", async () => {
    const ctx = await makeApp({ trustProxyHops: 1 });
    const s = await seedCompany(ctx, "gate-pw");
    const it = await itSeat(ctx, s, "it.gate-pw@example.com");
    const rep = await member(ctx, s.owner, s.companyId,
      "rep.gate-pw@example.com", "employee");
    await listOn(ctx, s, it);
    const before = await sessionCount(ctx);
    const r = await password(ctx, rep.email, OUTSIDE);
    expect(r.status, r.text).toBe(403);
    expect(r.body.error.code).toBe("IP_NOT_ALLOWED");
    expect(await sessionCount(ctx)).toBe(before);
  });

  it("signs in from inside the list", async () => {
    const ctx = await makeApp({ trustProxyHops: 1 });
    const s = await seedCompany(ctx, "gate-pw-in");
    const it = await itSeat(ctx, s, "it.gate-pw-in@example.com");
    const rep = await member(ctx, s.owner, s.companyId,
      "rep.gate-pw-in@example.com", "employee");
    await listOn(ctx, s, it);
    const r = await password(ctx, rep.email, INSIDE);
    expect(r.status, r.text).toBe(200);
    expect(r.body.token).toEqual(expect.any(String));
  });

  it("answers a wrong password from outside as an ordinary wrong " +
    "password, the same as an unknown email", async () => {
    const ctx = await makeApp({ trustProxyHops: 1 });
    const s = await seedCompany(ctx, "gate-wrong");
    const it = await itSeat(ctx, s, "it.gate-wrong@example.com");
    const rep = await member(ctx, s.owner, s.companyId,
      "rep.gate-wrong@example.com", "employee");
    await listOn(ctx, s, it);
    const before = await sessionCount(ctx);
    const wrong = await password(ctx, rep.email, OUTSIDE, "wrong pass!!");
    const unknown = await password(ctx, "nobody@example.com", OUTSIDE);
    for (const r of [wrong, unknown]) {
      expect(r.status).toBe(401);
      expect(r.body.error.code).toBe("INVALID_CREDENTIALS");
    }
    expect(await sessionCount(ctx)).toBe(before);
  });

  it("refuses an unreadable address while the list is on, and writes " +
    "at most one refusal row per person and address per hour", async () => {
    const ctx = await makeApp({ trustProxyHops: 1 });
    const s = await seedCompany(ctx, "gate-null");
    const it = await itSeat(ctx, s, "it.gate-null@example.com");
    const rep = await member(ctx, s.owner, s.companyId,
      "rep.gate-null@example.com", "employee");
    await listOn(ctx, s, it);
    for (let i = 0; i < 3; i++) {
      const r = await password(ctx, rep.email, null);
      expect(r.status).toBe(403);
      expect(r.body.error.code).toBe("IP_NOT_ALLOWED");
    }
    expect(await refusalRows(ctx, s.companyId)).toBe(1);
    ctx.clock.advance(HOUR + 1_000);
    expect((await password(ctx, rep.email, OUTSIDE)).status).toBe(403);
    expect(await refusalRows(ctx, s.companyId)).toBe(2);
  });

  it("does not refuse an unreadable address while the list is off",
    async () => {
    const ctx = await makeApp({ trustProxyHops: 1 });
    const s = await seedCompany(ctx, "gate-off");
    const rep = await member(ctx, s.owner, s.companyId,
      "rep.gate-off@example.com", "employee");
    expect((await password(ctx, rep.email, null)).status).toBe(200);
  });

  it("a person in two companies signs in; only the listed one " +
    "is refused", async () => {
    const ctx = await makeApp({ trustProxyHops: 1 });
    const a = await seedCompany(ctx, "gate-ma");
    const b = await seedCompany(ctx, "gate-mb");
    const itA = await itSeat(ctx, a, "it.gate-ma@example.com");
    const x = await invited(ctx, a, "x.gate-m@example.com", "hr");
    await invited(ctx, b, x.email, "hr");
    await listOn(ctx, a, itA);
    const r = await password(ctx, x.email, OUTSIDE);
    expect(r.status, r.text).toBe(200);
    expect(r.body.memberships).toHaveLength(2);
    const token = r.body.token as string;
    const listed = await call(ctx.app, token, a.companyId, "GET",
      "/v1/employees", undefined, from(OUTSIDE));
    expect(listed.status).toBe(403);
    expect(listed.body.error.code).toBe("IP_NOT_ALLOWED");
    const open = await call(ctx.app, token, b.companyId, "GET",
      "/v1/employees", undefined, from(OUTSIDE));
    expect(open.status, open.text).toBe(200);
  });

  it("refuses a person whose every company refuses the address", async () => {
    const ctx = await makeApp({ trustProxyHops: 1 });
    const a = await seedCompany(ctx, "gate-ea");
    const b = await seedCompany(ctx, "gate-eb");
    const itA = await itSeat(ctx, a, "it.gate-ea@example.com");
    const itB = await itSeat(ctx, b, "it.gate-eb@example.com");
    const x = await invited(ctx, a, "x.gate-e@example.com", "hr");
    await invited(ctx, b, x.email, "hr");
    await listOn(ctx, a, itA);
    await listOn(ctx, b, itB);
    const r = await password(ctx, x.email, OUTSIDE);
    expect(r.status).toBe(403);
    expect(r.body.error.code).toBe("IP_NOT_ALLOWED");
  });
});

/** An SSO sign-in (Google, fake OIDC), from `ip`. */
async function ssoFrom(ctx: Ctx, ip: string, sub: string, email: string,
  link?: string) {
  const start = link !== undefined
    ? await call(ctx.app, link, null, "POST",
      "/v1/me/sso-identities/google/link", undefined, from(ip))
    : await call(ctx.app, null, null, "POST",
      "/v1/auth/sso/google/start", { intent: "login" }, from(ip));
  if (start.status !== 200) return start;
  const s = oidcOf(ctx).starts.at(-1)!;
  const now = Math.floor(ctx.clock.now.getTime() / 1000);
  const code = `code-gate-${n++}`;
  oidcOf(ctx).codes.set(code, oidcOf(ctx).issuer.idToken({
    iss: "https://accounts.google.com", aud: "client-google",
    nonce: s.nonce, exp: now + 600, iat: now, sub, email,
    email_verified: true, hd: "acme.test" }));
  return call(ctx.app, link ?? null, null, "POST",
    "/v1/auth/sso/google/callback", { code, state: s.state,
      binding: start.body.binding }, from(ip));
}

describe("SSO completion is gated by the network list", () => {
  it("refuses an SSO sign-in from outside, with no session; inside " +
    "signs in", async () => {
    const ctx = await makeApp({ trustProxyHops: 1 });
    const a = await signup(ctx.app, "gate-sso");
    const m = await enableMfa(ctx.app, ctx.clock, a);
    const owner = { token: m.token, userId: a.userId, email: a.email };
    const s: Seeded = { companyId: a.companyId, owner } as Seeded;
    const it = await itSeat(ctx, s, "it.gate-sso@example.com");
    const linked = await ssoFrom(ctx, INSIDE, "g-gate", a.email, m.token);
    expect(linked.status, linked.text).toBe(200);
    await listOn(ctx, s, it);
    const before = await sessionCount(ctx);
    const out = await ssoFrom(ctx, OUTSIDE, "g-gate", a.email);
    expect(out.status, out.text).toBe(403);
    expect(out.body.error.code).toBe("IP_NOT_ALLOWED");
    expect(await sessionCount(ctx)).toBe(before);
    const inside = await ssoFrom(ctx, INSIDE, "g-gate", a.email);
    expect(inside.status, inside.text).toBe(200);
  });
});

describe("accepting an invite is gated by the network list", () => {
  it("creates no session when accepted from outside the list", async () => {
    const ctx = await makeApp({ trustProxyHops: 1 });
    const s = await seedCompany(ctx, "gate-inv");
    const it = await itSeat(ctx, s, "it.gate-inv@example.com");
    const outside = await call(ctx.app, s.owner.token, s.companyId, "POST",
      "/v1/users/invite", { email: "out.gate-inv@example.com",
        role: "hr" });
    const inside = await call(ctx.app, s.owner.token, s.companyId, "POST",
      "/v1/users/invite", { email: "in.gate-inv@example.com", role: "hr" });
    await listOn(ctx, s, it);
    const before = await sessionCount(ctx);
    const refused = await call(ctx.app, null, null, "POST",
      "/v1/auth/accept-invite", { setupToken: outside.body.setupToken,
        password: PASSWORD, displayName: "Out" }, from(OUTSIDE));
    expect(refused.status, refused.text).toBe(403);
    expect(refused.body.error.code).toBe("IP_NOT_ALLOWED");
    expect(await sessionCount(ctx)).toBe(before);
    const ok = await call(ctx.app, null, null, "POST",
      "/v1/auth/accept-invite", { setupToken: inside.body.setupToken,
        password: PASSWORD, displayName: "In" }, from(INSIDE));
    expect(ok.status, ok.text).toBe(200);
  });
});
