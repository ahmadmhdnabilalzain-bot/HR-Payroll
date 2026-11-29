import { describe, expect, it } from "vitest";
import { sha256Hex } from "../src/audit/canonical";
import { withTenant } from "../src/db/tenant";
import { passwordProblem } from "../src/auth/password-policy";
import { totpCodeFor } from "./helpers/mfa-codes";
import { seedCompany, type Seeded } from "./helpers/seed";
import { call, login, makeApp, PASSWORD, signup } from "./helpers/test-app";

type Ctx = Awaited<ReturnType<typeof makeApp>>;
const NEW_PASSWORD = "a different long passphrase";
const codeOf = (r: { body: any }) => r.body?.error?.code;

const rows = (ctx: Ctx, sql: string, args: unknown[] = []) =>
  withTenant(ctx.deps.db, { companyId: null, userId: null },
    (tx) => tx.query<Record<string, any>>(sql, args));

async function auditActions(ctx: Ctx, s: Seeded): Promise<string[]> {
  const r = await call(ctx.app, s.owner.token, s.companyId, "GET",
    "/v1/audit-events?limit=200");
  return r.body.items.map((e: { action: string }) => e.action);
}

describe("the password rule", () => {
  const who = { email: "dana.smith@example.com", displayName: "Dana Smith" };
  it("needs 12 characters, no common password, no own details", () => {
    expect(passwordProblem("short pw 1", who)).toBe("length");
    expect(passwordProblem("password1234", who)).toBe("common");
    expect(passwordProblem("Pass-Word 1234", who)).toBe("common");
    expect(passwordProblem("qwertyuiop12", who)).toBe("common");
    expect(passwordProblem("ababababababab", who)).toBe("common");
    expect(passwordProblem("my dana.smith pw", who)).toBe("own-details");
    expect(passwordProblem("xxsmithxxxxxxxxx", who)).toBe("own-details");
    expect(passwordProblem("SMITH is my name", who)).toBe("own-details");
  });
  it("has no composition rules", () => {
    for (const ok of ["alllowercaseletters", "correct horse battery staple",
      "123987456321", "نموذجكلمةمرورطويلة"]) {
      expect(passwordProblem(ok, who), ok).toBeNull();
    }
  });
  it("is checked at signup, and a refusal says only so", async () => {
    const ctx = await makeApp();
    const r = await call(ctx.app, null, null, "POST", "/v1/signup", {
      companyName: "Weak Co", email: "weak@example.com",
      password: "password1234", displayName: "Weak Person" });
    expect(r.status).toBe(400);
    expect(codeOf(r)).toBe("PASSWORD_REJECTED");
    expect(r.text).not.toContain("password1234");
  });
});

describe("changing the password", () => {
  it("needs the current one, applies the rule, ends other sessions, and " +
    "is audited without secrets", async () => {
    const ctx = await makeApp();
    const s = await seedCompany(ctx, "pc1");
    const other = await login(ctx.app, s.hr.email, PASSWORD,
      await totpCodeFor(ctx, s.hr.email));
    const mine = await login(ctx.app, s.hr.email, PASSWORD,
      await totpCodeFor(ctx, s.hr.email));
    const path = "/v1/auth/password";
    const bad = await call(ctx.app, mine.body.token, null, "POST", path,
      { currentPassword: "not my password", newPassword: NEW_PASSWORD });
    expect(codeOf(bad)).toBe("INVALID_CREDENTIALS");
    const weak = await call(ctx.app, mine.body.token, null, "POST", path,
      { currentPassword: PASSWORD, newPassword: "password1234" });
    expect(codeOf(weak)).toBe("PASSWORD_REJECTED");
    const ok = await call(ctx.app, mine.body.token, null, "POST", path,
      { currentPassword: PASSWORD, newPassword: NEW_PASSWORD });
    expect(ok.status, ok.text).toBe(204);
    expect((await call(ctx.app, mine.body.token, null, "GET", "/v1/me"))
      .status).toBe(200);
    expect((await call(ctx.app, other.body.token, null, "GET", "/v1/me"))
      .status).toBe(401);
    expect(codeOf(await login(ctx.app, s.hr.email, PASSWORD))).toBe(
      "INVALID_CREDENTIALS");
    expect((await login(ctx.app, s.hr.email, NEW_PASSWORD)).status)
      .toBe(200);
    const events = await call(ctx.app, s.owner.token, s.companyId, "GET",
      "/v1/audit-events?limit=200");
    const line = events.body.items.find((e: { action: string }) =>
      e.action === "account.password-changed");
    expect(line.entityId).toBe(s.hr.userId);
    expect(JSON.stringify(line)).not.toContain(NEW_PASSWORD);
    expect(JSON.stringify(ctx.logs)).not.toContain(NEW_PASSWORD);
  });

  it("sign out everywhere ends every session, this one too", async () => {
    const ctx = await makeApp();
    const s = await seedCompany(ctx, "pc2");
    const a = await login(ctx.app, s.hr.email, PASSWORD,
      await totpCodeFor(ctx, s.hr.email));
    const b = await login(ctx.app, s.hr.email, PASSWORD,
      await totpCodeFor(ctx, s.hr.email));
    const wrong = await call(ctx.app, a.body.token, null, "POST",
      "/v1/auth/sessions/revoke-all", { password: "nope nope nope" });
    expect(codeOf(wrong)).toBe("INVALID_CREDENTIALS");
    const ok = await call(ctx.app, a.body.token, null, "POST",
      "/v1/auth/sessions/revoke-all", { password: PASSWORD });
    expect(ok.status, ok.text).toBe(204);
    for (const t of [a.body.token, b.body.token, s.hr.token]) {
      expect((await call(ctx.app, t, null, "GET", "/v1/me")).status)
        .toBe(401);
    }
    expect(await auditActions(ctx, s)).toContain(
      "account.signed-out-everywhere");
  });
});

describe("password reset by email", () => {
  const ask = (ctx: Ctx, email: string) => call(ctx.app, null, null,
    "POST", "/v1/auth/password-reset", { email });
  const tokenOf = (ctx: Ctx, i = -1) => {
    const text = ctx.fakes.outbox.email.at(i)!.text;
    return /[A-Za-z0-9_-]{43}/.exec(text)![0];
  };
  const flush = () => new Promise((r) => setTimeout(r, 20));

  it("answers the same for a known and an unknown address", async () => {
    const ctx = await makeApp();
    const s = await seedCompany(ctx, "pr1");
    const known = await ask(ctx, s.hr.email);
    const unknown = await ask(ctx, "nobody@example.com");
    await flush();
    expect(known.status).toBe(204);
    expect([unknown.status, unknown.text, [...unknown.headers.keys()]
      .filter((h) => h !== "x-request-id").sort()])
      .toEqual([known.status, known.text, [...known.headers.keys()]
        .filter((h) => h !== "x-request-id").sort()]);
    expect(ctx.fakes.outbox.email.length).toBe(1);
    expect(ctx.fakes.outbox.email[0]!.to).toBe(s.hr.email);
  });

  it("the token is hashed at rest, never logged, single use, short",
    async () => {
      const ctx = await makeApp();
      const s = await seedCompany(ctx, "pr2");
      await ask(ctx, s.hr.email);
      await flush();
      const token = tokenOf(ctx);
      const [row] = await rows(ctx, "SELECT * FROM password_resets");
      expect(row!.token_hash).toBe(sha256Hex(token));
      expect(JSON.stringify(row)).not.toContain(token);
      expect(JSON.stringify(ctx.logs)).not.toContain(token);
      const weak = await call(ctx.app, null, null, "POST",
        "/v1/auth/password-reset/confirm",
        { token, newPassword: "password1234" });
      expect(codeOf(weak)).toBe("PASSWORD_REJECTED");
      const old = await login(ctx.app, s.hr.email, PASSWORD,
        await totpCodeFor(ctx, s.hr.email));
      expect(old.status).toBe(200);
      const ok = await call(ctx.app, null, null, "POST",
        "/v1/auth/password-reset/confirm",
        { token, newPassword: NEW_PASSWORD });
      expect(ok.status, ok.text).toBe(204);
      expect(ok.text).toBe("");
      // No session came back; every old session is gone.
      expect((await call(ctx.app, old.body.token, null, "GET", "/v1/me"))
        .status).toBe(401);
      const again = await call(ctx.app, null, null, "POST",
        "/v1/auth/password-reset/confirm",
        { token, newPassword: "yet another passphrase" });
      expect(codeOf(again)).toBe("RESET_TOKEN_INVALID");
      // The second step stays: the password alone is a limited session.
      const pw = await login(ctx.app, s.hr.email, NEW_PASSWORD);
      expect(pw.status).toBe(200);
      const limited = await call(ctx.app, pw.body.token, s.companyId,
        "GET", "/v1/employees");
      expect(codeOf(limited)).toBe("MFA_REQUIRED");
      const [spent] = await rows(ctx, "SELECT used_at FROM password_resets");
      expect(spent!.used_at).not.toBeNull();
      expect(await auditActions(ctx, s)).toContain("account.password-reset");
    });

  it("a link ends after 30 minutes and an unknown token is the same error",
    async () => {
      const ctx = await makeApp();
      const s = await seedCompany(ctx, "pr3");
      await ask(ctx, s.hr.email);
      await flush();
      const token = tokenOf(ctx);
      ctx.clock.advance(31 * 60_000);
      const late = await call(ctx.app, null, null, "POST",
        "/v1/auth/password-reset/confirm",
        { token, newPassword: NEW_PASSWORD });
      const junk = await call(ctx.app, null, null, "POST",
        "/v1/auth/password-reset/confirm",
        { token: "x".repeat(43), newPassword: NEW_PASSWORD });
      expect(codeOf(late)).toBe("RESET_TOKEN_INVALID");
      expect(late.status).toBe(junk.status);
      expect(late.body.error.message).toBe(junk.body.error.message);
    });

  it("is limited per account (3 an hour) and per address", async () => {
    const ctx = await makeApp({ authLimits: { signupPerIpPerHour: 5 } });
    const s = await seedCompany(ctx, "pr4");
    for (let i = 0; i < 4; i++) {
      expect((await ask(ctx, s.hr.email)).status).toBe(204);
    }
    await flush();
    const [n] = await rows(ctx, "SELECT count(*)::int AS n FROM " +
      "password_resets");
    expect(n!.n).toBe(3);
    const last = await ask(ctx, "other@example.com");
    expect(last.status).toBe(204);
    const over = await ask(ctx, "other2@example.com");
    expect(over.status).toBe(429);
  });

  it("makes no link for an account with no password", async () => {
    const ctx = await makeApp();
    await signup(ctx.app, "pr5");
    await rows(ctx, "SELECT 1");
    await withTenant(ctx.deps.db, { companyId: null, userId: null },
      (tx) => tx.query("UPDATE users SET password_hash = NULL WHERE " +
        "lower(email) = 'pr5@example.com'"));
    expect((await ask(ctx, "pr5@example.com")).status).toBe(204);
    await flush();
    expect(ctx.fakes.outbox.email.length).toBe(0);
  });
});

describe("the second step: recovery codes and owner reset", () => {
  it("codes are shown once, single use, and a new set replaces the old",
    async () => {
      const ctx = await makeApp();
      const s = await seedCompany(ctx, "rc1");
      const full = await login(ctx.app, s.hr.email, PASSWORD,
        await totpCodeFor(ctx, s.hr.email));
      const wrong = await call(ctx.app, full.body.token, null, "POST",
        "/v1/auth/mfa/recovery-codes", { password: "not the password" });
      expect(codeOf(wrong)).toBe("INVALID_CREDENTIALS");
      const set1 = await call(ctx.app, full.body.token, null, "POST",
        "/v1/auth/mfa/recovery-codes", { password: PASSWORD });
      expect(set1.status, set1.text).toBe(200);
      expect(set1.body.codes.length).toBe(8);
      const stored = JSON.stringify(await rows(ctx,
        "SELECT * FROM mfa_recovery_codes"));
      for (const c of set1.body.codes) expect(stored).not.toContain(c);
      const set2 = await call(ctx.app, full.body.token, null, "POST",
        "/v1/auth/mfa/recovery-codes", { password: PASSWORD });
      // A replaced code no longer works.
      const limited = await login(ctx.app, s.hr.email, PASSWORD);
      const old = await call(ctx.app, limited.body.token, null, "POST",
        "/v1/auth/mfa/recover", { password: PASSWORD,
          recoveryCode: set1.body.codes[0] });
      expect(codeOf(old)).toBe("MFA_CODE_INVALID");
      const bad = await call(ctx.app, limited.body.token, null, "POST",
        "/v1/auth/mfa/recover", { password: PASSWORD,
          recoveryCode: "wrongwrong" });
      expect(codeOf(bad)).toBe("MFA_CODE_INVALID");
      const ok = await call(ctx.app, limited.body.token, null, "POST",
        "/v1/auth/mfa/recover", { password: PASSWORD,
          recoveryCode: set2.body.codes[0].toUpperCase() });
      expect(ok.status, ok.text).toBe(200);
      expect(ok.body.user.mfaEnrolled).toBe(false);
      // The limited session is whole now, and the account must enrol
      // again; the used code is spent.
      const emp = await call(ctx.app, limited.body.token, s.companyId,
        "GET", "/v1/employees");
      expect(emp.status, emp.text).toBe(200);
      expect(await auditActions(ctx, s)).toContain(
        "account.second-step-recovered");
      const [left] = await rows(ctx, "SELECT count(*)::int AS n FROM " +
        "mfa_recovery_codes WHERE spent_at IS NULL");
      expect(left!.n).toBe(0);
    });

  it("wrong recovery codes count towards the account lock", async () => {
    const ctx = await makeApp();
    const s = await seedCompany(ctx, "rc2");
    const limited = await login(ctx.app, s.hr.email, PASSWORD);
    let last = null;
    for (let i = 0; i < 6; i++) {
      last = await call(ctx.app, limited.body.token, null, "POST",
        "/v1/auth/mfa/recover", { password: PASSWORD,
          recoveryCode: `wrongcode${i}x` });
    }
    expect(codeOf(last!)).toBe("ACCOUNT_LOCKED");
  });

  it("an owner resets a member's second step, with a recent code, " +
    "audited", async () => {
    const ctx = await makeApp({ mfaRecentMinutes: 15 });
    const s = await seedCompany(ctx, "rc3");
    const path = `/v1/users/${s.employee.userId}/mfa-reset`;
    const target = await login(ctx.app, s.employee.email, PASSWORD,
      await totpCodeFor(ctx, s.employee.email));
    ctx.clock.advance(20 * 60_000);
    const stale = await call(ctx.app, s.owner.token, s.companyId, "POST",
      path);
    expect(codeOf(stale)).toBe("MFA_RECENT_REQUIRED");
    const step = await call(ctx.app, s.owner.token, null, "POST",
      "/v1/auth/mfa/step-up",
      { code: await totpCodeFor(ctx, s.owner.email) });
    expect(step.status, step.text).toBe(200);
    const ok = await call(ctx.app, s.owner.token, s.companyId, "POST",
      path);
    expect(ok.status, ok.text).toBe(200);
    expect(ok.body.mfaEnrolled).toBe(false);
    expect((await call(ctx.app, target.body.token, null, "GET", "/v1/me"))
      .status).toBe(401);
    const plain = await login(ctx.app, s.employee.email, PASSWORD);
    expect(plain.status).toBe(200);
    expect(plain.body.user.mfaEnrolled).toBe(false);
    expect(await auditActions(ctx, s)).toContain(
      "account.second-step-reset");
  });

  it("refuses an owner, oneself, a non-member and a shared account",
    async () => {
      const ctx = await makeApp();
      const s = await seedCompany(ctx, "rc4");
      const refuse = async (id: string) => codeOf(await call(ctx.app,
        s.owner.token, s.companyId, "POST", `/v1/users/${id}/mfa-reset`));
      expect(await refuse(s.owner.userId)).toBe("MFA_RESET_NOT_ALLOWED");
      // A second owner.
      const inv = await call(ctx.app, s.owner.token, s.companyId, "POST",
        "/v1/users/invite", { email: "owner2.rc4@example.com",
          role: "owner" });
      const acc = await call(ctx.app, null, null, "POST",
        "/v1/auth/accept-invite", { setupToken: inv.body.setupToken,
          password: PASSWORD, displayName: "Second Boss" });
      expect(await refuse(acc.body.user.id)).toBe("MFA_RESET_NOT_ALLOWED");
      expect(await refuse("11111111-1111-4111-8111-111111111111"))
        .toBe("NOT_FOUND");
      // The employee also belongs to another company.
      const other = await seedCompany(ctx, "rc4b");
      const inv2 = await call(ctx.app, other.owner.token, other.companyId,
        "POST", "/v1/users/invite", { email: s.employee.email,
          role: "employee" });
      const acc2 = await call(ctx.app, null, null, "POST",
        "/v1/auth/accept-invite", { setupToken: inv2.body.setupToken,
          password: PASSWORD, displayName: "x" });
      expect(acc2.status, acc2.text).toBe(200);
      expect(await refuse(s.employee.userId)).toBe("MFA_RESET_NOT_ALLOWED");
      // A person with one company only can be reset (the manager).
      const ok = await call(ctx.app, s.owner.token, s.companyId, "POST",
        `/v1/users/${s.manager.userId}/mfa-reset`);
      expect(ok.status, ok.text).toBe(200);
    });
});
