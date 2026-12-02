import { describe, expect, it } from "vitest";
import { withTenant } from "../src/db/tenant";
import {
  confirmSignInPhone,
} from "./helpers/security-sign-in-code-flow";
import { member, seedCompany } from "./helpers/seed";
import { captureSql } from "./helpers/sql-spy";
import { call, makeApp, PASSWORD } from "./helpers/test-app";

/**
 * Sign-in code hardening: a number is a factor only once the account
 * holder confirms it (A), unauthenticated refusals write no audit row (B),
 * a per-person wrong-code count (C), and the same work for an unknown
 * account as for a known one (D). Each test fails when its fix is removed.
 */
type Ctx = Awaited<ReturnType<typeof makeApp>>;

const SETTINGS = "/v1/security/sign-in-code";
const SEND = "/v1/auth/sign-in-code";
const VERIFY = "/v1/auth/sign-in-code/verify";
const ASK_PHONE = "/v1/me/sign-in-phone/code";
const CONFIRM_PHONE = "/v1/me/sign-in-phone/confirm";
const PHONE = (id: string) => `/v1/security/sign-in-phones/${id}`;
const RESEND = 31_000;
const HOUR = 60 * 60_000;
const ANSWER = ["challengeId", "expiresInSeconds", "resendAfterSeconds"];

/** A company with its owner and an IT seat. */
async function company(ctx: Ctx, name: string) {
  const s = await seedCompany(ctx, name);
  const it = await member(ctx, s.owner, s.companyId,
    `it.${name}@example.com`, "manager");
  await withTenant(ctx.deps.db, { companyId: s.companyId, userId: null },
    (tx) => tx.query("UPDATE memberships SET role = 'it' WHERE " +
      "company_id = $1 AND user_id = $2", [s.companyId, it.userId]));
  return { s, it };
}

async function switchOn(ctx: Ctx, token: string, companyId: string) {
  const r = await call(ctx.app, token, companyId, "PUT", SETTINGS,
    { enabled: true });
  expect(r.status, r.text).toBe(200);
}

async function auditRows(ctx: Ctx, companyId: string) {
  return withTenant(ctx.deps.db, { companyId, userId: null }, (tx) =>
    tx.query<{ action: string; data: { status?: string } }>(
      "SELECT action, data FROM audit_events WHERE company_id = $1 " +
      "ORDER BY seq", [companyId]));
}

const textsTo = (ctx: Ctx, phone: string) =>
  ctx.sms.outbox().filter((m) => m.to === phone);

const ask = (ctx: Ctx, body: Record<string, string>, ip?: string) =>
  call(ctx.app, null, null, "POST", SEND, body,
    ip === undefined ? {} : { "x-forwarded-for": ip });

describe("a proposed number is not a sign-in factor (A)", () => {
  it("no code is texted to a number IT proposed until the account " +
    "holder confirms it", async () => {
      const ctx = await makeApp();
      const { s, it } = await company(ctx, "a-propose-co");
      await switchOn(ctx, it.token, s.companyId);
      const phone = "+971501000901";
      await call(ctx.app, it.token, s.companyId, "PUT",
        PHONE(s.owner.userId), { phone });
      const refused = await ask(ctx, { userId: s.owner.userId });
      expect(refused.status).toBe(200);
      expect(textsTo(ctx, phone)).toHaveLength(0);

      await confirmSignInPhone(ctx, s.owner.token, s.companyId, phone);
      ctx.clock.advance(RESEND);
      const sent = await ask(ctx, { userId: s.owner.userId });
      expect(sent.status).toBe(200);
      // The confirmation text, then the sign-in text.
      expect(textsTo(ctx, phone)).toHaveLength(2);
    });

  it("only the account holder's own session can ask for the " +
    "confirmation code", async () => {
      const ctx = await makeApp();
      const { s, it } = await company(ctx, "a-own-co");
      const phone = "+971501000902";
      await call(ctx.app, it.token, s.companyId, "PUT",
        PHONE(s.owner.userId), { phone });
      // IT has no number of its own, so its session is offered no code.
      const itAsks = await call(ctx.app, it.token, s.companyId, "POST",
        ASK_PHONE);
      expect(itAsks.status).toBe(404);
      const anon = await call(ctx.app, null, null, "POST", ASK_PHONE);
      expect(anon.status).toBe(401);
      expect(textsTo(ctx, phone)).toHaveLength(0);
    });

  it("a code sent to a number IT has since replaced cannot confirm the " +
    "new one", async () => {
      const ctx = await makeApp();
      const { s, it } = await company(ctx, "a-replace-co");
      const old = "+971501000903";
      const next = "+971501000904";
      await call(ctx.app, it.token, s.companyId, "PUT",
        PHONE(s.owner.userId), { phone: old });
      const asked = await call(ctx.app, s.owner.token, s.companyId, "POST",
        ASK_PHONE);
      expect(asked.status).toBe(200);
      const oldCode = ctx.sms.lastCodeFor(old);
      if (oldCode === null) throw new Error("no code for the old number");
      // IT replaces the number a little later than the code was sent.
      ctx.clock.advance(1_000);
      await call(ctx.app, it.token, s.companyId, "PUT",
        PHONE(s.owner.userId), { phone: next });
      const done = await call(ctx.app, s.owner.token, s.companyId, "POST",
        CONFIRM_PHONE, { challengeId: asked.body.challengeId,
          code: oldCode });
      expect(done.status, done.text).toBe(400);
      expect(done.body.error.code).toBe("SMS_CODE_WRONG");
      ctx.clock.advance(RESEND);
      await ask(ctx, { userId: s.owner.userId });
      expect(textsTo(ctx, next)).toHaveLength(0);
    });

  it("the public check refuses a code sent to confirm a number", async () => {
    const ctx = await makeApp();
    const { s, it } = await company(ctx, "a-public-co");
    await switchOn(ctx, it.token, s.companyId);
    const phone = "+971501000905";
    await call(ctx.app, it.token, s.companyId, "PUT",
      PHONE(s.owner.userId), { phone });
    const asked = await call(ctx.app, s.owner.token, s.companyId, "POST",
      ASK_PHONE);
    const code = ctx.sms.lastCodeFor(phone);
    if (code === null) throw new Error("no confirmation text");
    const signIn = await call(ctx.app, null, null, "POST", VERIFY,
      { challengeId: asked.body.challengeId, code });
    expect(signIn.status).toBe(400);
    expect(signIn.body.error.code).toBe("SMS_CODE_WRONG");
    // The same code still confirms the number, from the owner's session.
    const done = await call(ctx.app, s.owner.token, s.companyId, "POST",
      CONFIRM_PHONE, { challengeId: asked.body.challengeId, code });
    expect(done.status, done.text).toBe(200);
  });

  it("changing a confirmed number turns the factor off until it is " +
    "confirmed again, and each change is audited", async () => {
      const ctx = await makeApp();
      const { s, it } = await company(ctx, "a-change-co");
      await switchOn(ctx, it.token, s.companyId);
      const first = "+971501000906";
      const second = "+971501000907";
      await call(ctx.app, it.token, s.companyId, "PUT",
        PHONE(s.owner.userId), { phone: first });
      await confirmSignInPhone(ctx, s.owner.token, s.companyId, first);
      ctx.clock.advance(RESEND);
      await ask(ctx, { userId: s.owner.userId });
      expect(textsTo(ctx, first)).toHaveLength(2);

      await call(ctx.app, it.token, s.companyId, "PUT",
        PHONE(s.owner.userId), { phone: second });
      ctx.clock.advance(RESEND);
      await ask(ctx, { userId: s.owner.userId });
      expect(textsTo(ctx, second)).toHaveLength(0);

      const rows = (await auditRows(ctx, s.companyId)).filter((r) =>
        r.action === "security.sign-in-phone-set");
      expect(rows.map((r) => r.data.status)).toEqual(["pending",
        "off-until-confirmed"]);
    });
});

describe("refusals write no audit row (B)", () => {
  it("with the switch off, a send writes no audit row and texts nothing",
    async () => {
      const ctx = await makeApp();
      const { s, it } = await company(ctx, "b-off-co");
      // Another company has the switch on, so a send for this one reaches
      // the refusal inside the company's transaction, not the early exit.
      const other = await company(ctx, "b-other-co");
      await switchOn(ctx, other.it.token, other.s.companyId);
      await call(ctx.app, it.token, s.companyId, "PUT",
        PHONE(s.owner.userId), { phone: "+971501000910" });
      const known = await ask(ctx, { userId: s.owner.userId });
      const nobody = await ask(ctx, { email: "nobody-b@example.com" });
      for (const r of [known, nobody]) {
        expect(r.status, r.text).toBe(200);
        expect(Object.keys(r.body).sort()).toEqual(ANSWER);
      }
      const refused = (await auditRows(ctx, s.companyId)).filter((r) =>
        r.action === "security.sign-in-code-refused");
      expect(refused).toEqual([]);
      expect(ctx.sms.outbox()).toHaveLength(0);
    });

  it("with no company's switch on, a send reads the switch and nothing " +
    "about people, and writes only the throttle", async () => {
      const ctx = await makeApp();
      const sql = captureSql(ctx);
      const r = await ask(ctx, { email: "someone-b@example.com" });
      expect(r.status).toBe(200);
      const touched = (table: string) => sql.some((q) => q.includes(table));
      // The switch is read by sign_in_code_on_anywhere() (migration 2147).
      expect(touched("sign_in_code_on_anywhere")).toBe(true);
      expect(touched("audit_events")).toBe(false);
      expect(touched("memberships")).toBe(false);
      expect(touched("security_sign_in_phones")).toBe(false);
      expect(touched("security_sign_in_challenges")).toBe(false);
      const writes = sql.filter((q) =>
        /^\s*(INSERT|UPDATE|DELETE)\b/i.test(q));
      expect(writes.every((q) => q.includes("throttle_counters")))
        .toBe(true);
    });

  it("a send over its address limit is refused before any audit row",
    async () => {
      const ctx = await makeApp({ trustProxyHops: 1,
        authLimits: { codeSendPerIpPerHour: 1 } });
      const { s, it } = await company(ctx, "b-throttle-co");
      await switchOn(ctx, it.token, s.companyId);
      const body = { userId: s.owner.userId };
      expect((await ask(ctx, body, "192.0.2.90")).status).toBe(200);
      const before = (await auditRows(ctx, s.companyId)).length;
      const over = await ask(ctx, body, "192.0.2.90");
      expect(over.status).toBe(429);
      expect((await auditRows(ctx, s.companyId)).length).toBe(before);
    });
});

describe("a person's wrong codes count across challenges (C)", () => {
  /** Fifteen challenges, each guessed wrong once: the person's count. */
  async function exhaust(ctx: Ctx, phone: string, userId: string) {
    for (let i = 0; i < 15; i++) {
      ctx.clock.advance(RESEND);
      const sent = await ask(ctx, { userId });
      expect(sent.status).toBe(200);
      const code = ctx.sms.lastCodeFor(phone);
      if (code === null) throw new Error("no code texted");
      const wrong = code === "000000" ? "111111" : "000000";
      const r = await call(ctx.app, null, null, "POST", VERIFY,
        { challengeId: sent.body.challengeId, code: wrong });
      expect(r.status).toBe(400);
    }
  }

  it("at fifteen wrong codes an hour, no new challenge is issued to " +
    "them, and the alert is logged", async () => {
      const ctx = await makeApp({ trustProxyHops: 0, authLimits: {
        codeSendPerIpPerHour: 1000, codeSendPerPairPerHour: 1000,
        codeCheckPerIpPerHour: 1000 } });
      const { s, it } = await company(ctx, "c-count-co");
      await switchOn(ctx, it.token, s.companyId);
      const phone = "+971501000920";
      await call(ctx.app, it.token, s.companyId, "PUT",
        PHONE(s.owner.userId), { phone });
      await confirmSignInPhone(ctx, s.owner.token, s.companyId, phone);
      await exhaust(ctx, phone, s.owner.userId);
      const before = textsTo(ctx, phone).length;
      ctx.clock.advance(RESEND);
      const held = await ask(ctx, { userId: s.owner.userId });
      expect(held.status).toBe(200);
      expect(Object.keys(held.body).sort()).toEqual(ANSWER);
      expect(textsTo(ctx, phone)).toHaveLength(before);
      expect(ctx.logs.some((l) =>
        l.event === "auth.account-under-attack")).toBe(true);
    });

  it("does not hold the person's password sign-in", async () => {
    const ctx = await makeApp({ trustProxyHops: 0, authLimits: {
      codeSendPerIpPerHour: 1000, codeSendPerPairPerHour: 1000,
      codeCheckPerIpPerHour: 1000 } });
    const { s, it } = await company(ctx, "c-password-co");
    await switchOn(ctx, it.token, s.companyId);
    const phone = "+971501000921";
    await call(ctx.app, it.token, s.companyId, "PUT",
      PHONE(s.owner.userId), { phone });
    await confirmSignInPhone(ctx, s.owner.token, s.companyId, phone);
    const password = () => call(ctx.app, null, null, "POST",
      "/v1/auth/login", { email: s.owner.email,
        password: PASSWORD });
    const before = await password();
    await exhaust(ctx, phone, s.owner.userId);
    const after = await password();
    expect(after.status).toBe(before.status);
    expect(after.status).not.toBe(429);
  });

  it("the hold ends with the hour", async () => {
    const ctx = await makeApp({ trustProxyHops: 0, authLimits: {
      codeSendPerIpPerHour: 1000, codeSendPerPairPerHour: 1000,
      codeCheckPerIpPerHour: 1000 } });
    const { s, it } = await company(ctx, "c-hour-co");
    await switchOn(ctx, it.token, s.companyId);
    const phone = "+971501000922";
    await call(ctx.app, it.token, s.companyId, "PUT",
      PHONE(s.owner.userId), { phone });
    await confirmSignInPhone(ctx, s.owner.token, s.companyId, phone);
    await exhaust(ctx, phone, s.owner.userId);
    ctx.clock.advance(HOUR + RESEND);
    const before = textsTo(ctx, phone).length;
    await ask(ctx, { userId: s.owner.userId });
    expect(textsTo(ctx, phone)).toHaveLength(before + 1);
  });
});

describe("an unknown account does the same work (D)", () => {
  /** The statements run by one send from an unknown or a known email. */
  async function sendStatements(email: "owner" | "unknown") {
    const ctx = await makeApp();
    const { s, it } = await company(ctx, `d-${email}-co`);
    await switchOn(ctx, it.token, s.companyId);
    const target = email === "owner" ? s.owner.email
      : `nobody-${email}@example.com`;
    const sql = captureSql(ctx);
    const r = await ask(ctx, { email: target });
    return { sql, status: r.status, body: r.body, ctx };
  }

  it("a known account without a phone and an unknown email make the " +
    "same store calls, and get the same answer", async () => {
      const known = await sendStatements("owner");
      const unknown = await sendStatements("unknown");
      expect(known.status).toBe(200);
      expect(unknown.status).toBe(200);
      expect(Object.keys(unknown.body).sort()).toEqual(
        Object.keys(known.body).sort());
      expect(unknown.sql).toEqual(known.sql);
      expect(known.sql.some((q) => q.includes("pg_advisory_xact_lock")))
        .toBe(true);
      expect(textsTo(known.ctx, "")).toHaveLength(0);
      expect(unknown.ctx.sms.outbox()).toHaveLength(0);
    });
});
