import { describe, expect, it } from "vitest";
import {
  confirmSignInPhone,
  seedSignInChallenge,
} from "./helpers/security-sign-in-code-flow";
import { withTenant } from "../src/db/tenant";
import { member, seedCompany } from "./helpers/seed";
import { call, makeApp } from "./helpers/test-app";

/**
 * Throttling for the sign-in code routes, per address and per account
 * text, through the shared throttle store (http/auth-throttle.ts). Each
 * limit has its own test, and each test fails when its limit is removed.
 */
const SEND = "/v1/auth/sign-in-code";
const VERIFY = "/v1/auth/sign-in-code/verify";
const SETTINGS = "/v1/security/sign-in-code";
const ANSWER = ["challengeId", "expiresInSeconds", "resendAfterSeconds"];
const PERSON = "00000000-0000-4000-8000-0000000000d1";

/** The address a request is read from (behind one trusted proxy). */
const from = (ip: string) => ({ "x-forwarded-for": ip });
const ask = (ctx: Awaited<ReturnType<typeof makeApp>>, ip: string,
  body: Record<string, string>) =>
  call(ctx.app, null, null, "POST", SEND, body, from(ip));

describe("sending a code: per address", () => {
  it("the third send from one address in an hour is 429, and another " +
    "address is still served", async () => {
    const ctx = await makeApp({ trustProxyHops: 1,
      authLimits: { codeSendPerIpPerHour: 2 } });
    const a = await ask(ctx, "192.0.2.10", { email: "a1@example.com" });
    const b = await ask(ctx, "192.0.2.10", { email: "a2@example.com" });
    const c = await ask(ctx, "192.0.2.10", { email: "a3@example.com" });
    expect(a.status).toBe(200);
    expect(b.status).toBe(200);
    expect(c.status, c.text).toBe(429);
    expect(c.body.error.code).toBe("RATE_LIMITED");
    expect(Number(c.headers.get("retry-after"))).toBeGreaterThan(0);
    const other = await ask(ctx, "198.51.100.9", { email: "a4@example.com" });
    expect(other.status).toBe(200);
  });
});

describe("sending a code: per address and account text", () => {
  it("the third send for one account text, from one address, is 429 " +
    "for that address only", async () => {
    const ctx = await makeApp({ trustProxyHops: 1,
      authLimits: { codeSendPerPairPerHour: 2 } });
    const email = "same-person@example.com";
    expect((await ask(ctx, "192.0.2.21", { email })).status).toBe(200);
    expect((await ask(ctx, "192.0.2.21", { email })).status).toBe(200);
    const third = await ask(ctx, "192.0.2.21", { email });
    expect(third.status, third.text).toBe(429);
    expect(third.body.error.code).toBe("RATE_LIMITED");
    // Another address is not held by that caller's count.
    const elsewhere = await ask(ctx, "192.0.2.22", { email });
    expect(elsewhere.status).toBe(200);
  });
});

describe("sending a code: many addresses cannot stop a real user", () => {
  it("past the alert level sends still go out, from any address, and " +
    "the answer is the sent shape", async () => {
    const ctx = await makeApp({ trustProxyHops: 1,
      authLimits: { codeSendAlertPerAccountPerHour: 2 } });
    const s = await seedCompany(ctx, "held-co");
    const it = await member(ctx, s.owner, s.companyId,
      "it.held@example.com", "manager");
    await withTenant(ctx.deps.db, { companyId: s.companyId, userId: null },
      (tx) => tx.query("UPDATE memberships SET role = 'it' WHERE " +
        "company_id = $1 AND user_id = $2", [s.companyId, it.userId]));
    const phone = "+971501000801";
    await call(ctx.app, it.token, s.companyId, "PUT", SETTINGS,
      { enabled: true });
    await call(ctx.app, it.token, s.companyId, "PUT",
      `/v1/security/sign-in-phones/${s.owner.userId}`, { phone });
    await confirmSignInPhone(ctx, s.owner.token, s.companyId, phone);
    ctx.clock.advance(31_000);
    const known = { userId: s.owner.userId };
    await ask(ctx, "192.0.2.51", known);
    // Past the 30-second resend wait, so only the cap can hold a text.
    ctx.clock.advance(31_000);
    await ask(ctx, "192.0.2.52", known);
    ctx.clock.advance(31_000);
    const third = await ask(ctx, "192.0.2.53", known);
    expect(third.status, third.text).toBe(200);
    expect(Object.keys(third.body).sort()).toEqual(ANSWER);
    // The confirmation text, then the three sends.
    expect(ctx.sms.outbox().filter((m: { to: string }) => m.to === phone))
      .toHaveLength(4);
  });

  it("a known and an unknown account get the same answer shape once " +
    "held", async () => {
      const ctx = await makeApp({ trustProxyHops: 1,
        authLimits: { codeSendAlertPerAccountPerHour: 1 } });
      const s = await seedCompany(ctx, "limit-shape-co");
      const known = { userId: s.owner.userId };
      const unknown = { email: "nobody-limit@example.com" };
      await ask(ctx, "192.0.2.31", known);
      await ask(ctx, "192.0.2.31", unknown);
      const knownHeld = await ask(ctx, "192.0.2.32", known);
      const unknownHeld = await ask(ctx, "192.0.2.32", unknown);
      for (const r of [knownHeld, unknownHeld]) {
        expect(r.status, r.text).toBe(200);
        expect(Object.keys(r.body).sort()).toEqual(ANSWER);
        expect(r.body.resendAfterSeconds).toBe(30);
        expect(r.body.expiresInSeconds).toBe(300);
      }
    });

  it("one person's id and email share one alert count", async () => {
    const ctx = await makeApp({ trustProxyHops: 1,
      authLimits: { codeSendAlertPerAccountPerHour: 1 } });
    const s = await seedCompany(ctx, "both-forms-co");
    const it = await member(ctx, s.owner, s.companyId,
      "it.forms@example.com", "manager");
    await withTenant(ctx.deps.db, { companyId: s.companyId, userId: null },
      (tx) => tx.query("UPDATE memberships SET role = 'it' WHERE " +
        "company_id = $1 AND user_id = $2", [s.companyId, it.userId]));
    const phone = "+971501000802";
    await call(ctx.app, it.token, s.companyId, "PUT", SETTINGS,
      { enabled: true });
    await call(ctx.app, it.token, s.companyId, "PUT",
      `/v1/security/sign-in-phones/${s.owner.userId}`, { phone });
    await confirmSignInPhone(ctx, s.owner.token, s.companyId, phone);
    ctx.clock.advance(31_000);
    await ask(ctx, "192.0.2.61", { userId: s.owner.userId });
    ctx.clock.advance(31_000);
    const byEmail = await ask(ctx, "192.0.2.62", { email: s.owner.email });
    expect(byEmail.status).toBe(200);
    expect(ctx.sms.outbox().filter((m: { to: string }) => m.to === phone))
      // The confirmation text, then the two sends.
      .toHaveLength(3);
  });
});

describe("checking a code: per address", () => {
  it("the fourth check from one address in an hour is 429, even with " +
    "the right code", async () => {
    const ctx = await makeApp({ trustProxyHops: 1,
      authLimits: { codeCheckPerIpPerHour: 3 } });
    const s = await seedCompany(ctx, "check-limit-co");
    const { handle, code } = await seedSignInChallenge(ctx, s.companyId,
      PERSON);
    const wrong = code === "000000" ? "111111" : "000000";
    for (let i = 0; i < 3; i++) {
      const r = await call(ctx.app, null, null, "POST", VERIFY,
        { challengeId: handle, code: wrong }, from("192.0.2.41"));
      expect(r.status).toBe(400);
    }
    const fourth = await call(ctx.app, null, null, "POST", VERIFY,
      { challengeId: handle, code }, from("192.0.2.41"));
    expect(fourth.status, fourth.text).toBe(429);
    expect(fourth.body.error.code).toBe("RATE_LIMITED");
  });
});
