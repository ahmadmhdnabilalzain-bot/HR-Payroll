import { describe, expect, it, vi } from "vitest";
import * as password from "../src/auth/password";
import { scryptGate } from "../src/auth/password";
import { withTenant } from "../src/db/tenant";
import { networkOf } from "../src/http/client-ip";
import {
  call,
  enableMfa,
  makeApp,
  PASSWORD,
  signup,
  type Res,
} from "./helpers/test-app";

/** Security review 2 and 3, part 2: full tables, the code delay. */
const xff = (ip: string) => ({ "x-forwarded-for": ip });
const WRONG = "wrong password!!";

function login(ctx: Awaited<ReturnType<typeof makeApp>>, ip: string,
  email: string, pw = PASSWORD, totp?: string): Promise<Res> {
  return call(ctx.app, null, null, "POST", "/v1/auth/login",
    { email, password: pw, ...(totp ? { totp } : {}) }, xff(ip));
}

const shape = (r: Res) => ({ status: r.status,
  error: { ...r.body.error, requestId: "" } });

describe("wrong codes are delayed from every address", () => {
  async function mfaWorld(name: string) {
    const ctx = await makeApp({ trustProxyHops: 1 });
    const a = await signup(ctx.app, name);
    const m = await enableMfa(ctx.app, ctx.clock, a);
    return { ctx, a, code: m.code };
  }

  it("guessing codes from many addresses is slowed, then bounded",
    async () => {
      const { ctx, a, code } = await mfaWorld("dist");
      for (let i = 0; i < 5; i++) {
        const r = await login(ctx, `192.0.2.${100 + i}`, a.email, PASSWORD,
          "000000");
        expect(r.status).toBe(401);
      }
      // A new address, the right password and the right code: delayed.
      ctx.clock.advance(1000);
      expect((await login(ctx, "192.0.2.150", a.email, PASSWORD, code()))
        .status).toBe(401);
      // The delay is bounded and short: the real user gets in.
      ctx.clock.advance(31_000);
      expect((await login(ctx, "192.0.2.151", a.email, PASSWORD, code()))
        .status).toBe(200);
      // Success reset the count.
      for (let i = 0; i < 4; i++) await login(ctx, `192.0.2.${160 + i}`,
        a.email, PASSWORD, "000000");
      ctx.clock.advance(30_000);
      expect((await login(ctx, "192.0.2.170", a.email, PASSWORD, code()))
        .status).toBe(200);
    });

  it("a delay never exceeds five minutes", async () => {
    const { ctx, a, code } = await mfaWorld("cap");
    for (let i = 0; i < 14; i++) {
      await login(ctx, `192.0.2.${i + 1}`, a.email, PASSWORD, "000000");
      ctx.clock.advance(6 * 60_000);
    }
    expect((await login(ctx, "192.0.2.99", a.email, PASSWORD, code()))
      .status).toBe(200);
  });

  it("wrong passwords from many addresses delay no one's code sign-in",
    async () => {
      const { ctx, a, code } = await mfaWorld("stranger");
      for (let i = 0; i < 30; i++) {
        await login(ctx, `198.51.100.${i + 1}`, a.email, WRONG, "000000");
      }
      // A new code step (a used code is never accepted twice).
      ctx.clock.advance(31_000);
      expect((await login(ctx, "198.51.100.200", a.email, PASSWORD, code()))
        .status).toBe(200);
    });
});

describe("the code delay: decay, trusted networks, alerts", () => {
  async function mfaWorld(name: string) {
    const ctx = await makeApp({ trustProxyHops: 1 });
    const a = await signup(ctx.app, name);
    const m = await enableMfa(ctx.app, ctx.clock, a);
    return { ctx, a, code: m.code };
  }
  const bad = (ctx: Awaited<ReturnType<typeof makeApp>>, ip: string,
    email: string) => login(ctx, ip, email, PASSWORD, "000000");

  it("a count is forgotten after a quiet hour", async () => {
    const { ctx, a, code } = await mfaWorld("decay");
    for (let i = 0; i < 5; i++) await bad(ctx, `192.0.2.${i + 1}`, a.email);
    ctx.clock.advance(61 * 60_000);
    // Four more wrong codes start from zero: no delay yet.
    for (let i = 0; i < 4; i++) await bad(ctx, `192.0.2.${i + 20}`, a.email);
    expect((await login(ctx, "192.0.2.60", a.email, PASSWORD, code()))
      .status).toBe(200);
  });

  it("a network that signed in with a code passes the delay", async () => {
    const { ctx, a, code } = await mfaWorld("trusted");
    // The real user signs in with a code from home.
    ctx.clock.advance(31_000);
    expect((await login(ctx, "198.51.100.10", a.email, PASSWORD, code()))
      .status).toBe(200);
    // Someone with the password guesses codes from elsewhere.
    for (let i = 0; i < 5; i++) await bad(ctx, `203.0.113.${i + 1}`, a.email);
    ctx.clock.advance(31_000);
    await bad(ctx, "203.0.113.20", a.email);
    ctx.clock.advance(61_000);
    await bad(ctx, "203.0.113.21", a.email);
    // A two minute delay is running; the code step has moved on.
    ctx.clock.advance(31_000);
    // The delay holds for a new network, not for the trusted one.
    expect((await login(ctx, "203.0.113.99", a.email, PASSWORD, code()))
      .status).toBe(401);
    expect((await login(ctx, "198.51.100.10", a.email, PASSWORD, code()))
      .status).toBe(200);
  });

  it("starting a delay is logged as a security event", async () => {
    const { ctx, a } = await mfaWorld("alert");
    ctx.logs.length = 0;
    for (let i = 0; i < 6; i++) await bad(ctx, `192.0.2.${i + 1}`, a.email);
    expect(ctx.logs.filter((l) => l.event === "auth.totp-delay-started"))
      .toEqual([expect.objectContaining({ userId: a.userId,
        failures: 5 })]);
  });
});
