import { describe, expect, it } from "vitest";
import { seedSignInChallenge } from "./helpers/security-sign-in-code-flow";
import { seedCompany } from "./helpers/seed";
import { call, makeApp } from "./helpers/test-app";

/**
 * Throttling for the sign-in code routes, per address and per account
 * text, through the shared throttle store (http/auth-throttle.ts). Each
 * limit has its own test, and each test fails when its limit is removed.
 */
const SEND = "/v1/auth/sign-in-code";
const VERIFY = "/v1/auth/sign-in-code/verify";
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

describe("sending a code: per account text", () => {
  it("the third send for one account text is 429 from any address",
    async () => {
    const ctx = await makeApp({ trustProxyHops: 1,
      authLimits: { codeSendPerAccountPerHour: 2 } });
    const email = "same-person@example.com";
    expect((await ask(ctx, "192.0.2.21", { email })).status).toBe(200);
    expect((await ask(ctx, "192.0.2.22", { email })).status).toBe(200);
    const third = await ask(ctx, "192.0.2.23", { email });
    expect(third.status, third.text).toBe(429);
    expect(third.body.error.code).toBe("RATE_LIMITED");
  });
});

describe("sending a code: the limited answer does not reveal accounts", () => {
  it("a known and an unknown account get the same 429 once limited",
    async () => {
      const ctx = await makeApp({ trustProxyHops: 1,
        authLimits: { codeSendPerAccountPerHour: 1 } });
      const s = await seedCompany(ctx, "limit-shape-co");
      const known = { userId: s.owner.userId };
      const unknown = { email: "nobody-limit@example.com" };
      // Each text is used up once, then asked for again from a new address.
      await ask(ctx, "192.0.2.31", known);
      await ask(ctx, "192.0.2.31", unknown);
      const knownLimited = await ask(ctx, "192.0.2.32", known);
      const unknownLimited = await ask(ctx, "192.0.2.32", unknown);
      expect(knownLimited.status).toBe(429);
      expect(unknownLimited.status).toBe(429);
      const shape = (r: { body: { error: Record<string, unknown> } }) =>
        ({ ...r.body.error, requestId: "" });
      expect(shape(unknownLimited)).toEqual(shape(knownLimited));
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
