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

describe("a full table keeps delayed entries and still serves new callers",
  () => {
    it("a flood of fresh keys neither frees the attacker nor blocks others",
      async () => {
        const ctx = await makeApp({ trustProxyHops: 1,
          authLimits: { maxKeys: 6 } });
        const a = await signup(ctx.app, "evict");
        // The attacker is delayed at one address.
        for (let i = 0; i < 5; i++) await login(ctx, "192.0.2.80", a.email,
          WRONG);
        // Flood: far more keys than the tables hold.
        for (let i = 0; i < 40; i++) {
          const r = await login(ctx, `203.0.113.${i + 1}`,
            `u${i}@example.com`, WRONG);
          expect(r.status).toBe(401);
        }
        // A fresh, legitimate address still signs in.
        expect((await login(ctx, "198.51.100.77", a.email)).status)
          .toBe(200);
        // The delayed entry was not evicted to make room.
        ctx.logs.length = 0;
        expect((await login(ctx, "192.0.2.80", a.email)).status).toBe(401);
        expect(ctx.logs.filter((l) => l.event === "auth.login-held"))
          .toHaveLength(1);
      });

    it("with every entry hot, new callers share a coarse bucket, not a 429",
      async () => {
        const ctx = await makeApp({ trustProxyHops: 1,
          authLimits: { maxKeys: 3, perIpPerMinute: 1 } });
        const a = await signup(ctx.app, "hot");
        // Three addresses at their limit make every entry hot.
        for (let i = 1; i <= 3; i++) {
          await login(ctx, `192.0.2.${i}`, a.email);
          await login(ctx, `192.0.2.${i}`, a.email);
        }
        expect((await login(ctx, "198.51.100.1", a.email)).status)
          .toBe(200);
      });
  });

describe("the address gate runs first", () => {
  it("a refused request makes no (account, address) entry",
    async () => {
      const ctx = await makeApp({ trustProxyHops: 1,
        authLimits: { maxKeys: 4, perIpPerMinute: 1 } });
      const a = await signup(ctx.app, "gate");
      expect((await login(ctx, "192.0.2.90", a.email)).status).toBe(200);
      // Over the address limit: refused before a pair entry is made.
      expect((await login(ctx, "192.0.2.90", "x@example.com")).status)
        .toBe(429);
      expect(ctx.logs.filter((l) => l.event === "auth.login-held"))
        .toHaveLength(0);
    });
});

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

describe("trusted networks do not skip counting", () => {
  async function trustedWorld(name: string, freeAttempts = 5) {
    const ctx = await makeApp({ trustProxyHops: 1,
      authLimits: { freeAttempts } });
    const a = await signup(ctx.app, name);
    const m = await enableMfa(ctx.app, ctx.clock, a);
    // enableMfa signs in from an address with no proxy header: not
    // trusted. Sign in once from a real one.
    ctx.clock.advance(31_000);
    const ok = await login(ctx, "198.51.100.10", a.email, PASSWORD, m.code());
    expect(ok.status).toBe(200);
    const row = () => withTenant(ctx.deps.db, { companyId: null,
      userId: null }, (tx) => tx.query<{ totp_failures: number;
      totp_trusted_failures: number; totp_delay_until: string | null;
      totp_trusted_nets: string[] }>("SELECT totp_failures, " +
      "totp_trusted_failures, totp_delay_until, totp_trusted_nets FROM " +
      "users WHERE id = $1", [a.userId]));
    return { ctx, a, m, row };
  }

  it("the unknown address is never trusted", async () => {
    const ctx = await makeApp();
    const a = await signup(ctx.app, "unk");
    await enableMfa(ctx.app, ctx.clock, a);
    const [u] = await withTenant(ctx.deps.db, { companyId: null,
      userId: null }, (tx) => tx.query<{ totp_trusted_nets: string[] }>(
      "SELECT totp_trusted_nets FROM users WHERE id = $1", [a.userId]));
    expect(u!.totp_trusted_nets).toEqual([]);
  });

  it("wrong codes from a trusted network are counted and start the delay",
    async () => {
      const { ctx, a, row } = await trustedWorld("tcount");
      expect((await row())[0]!.totp_trusted_nets).toHaveLength(1);
      for (let i = 0; i < 5; i++) {
        await login(ctx, "198.51.100.10", a.email, PASSWORD, "000000");
      }
      const [u] = await row();
      expect(u!.totp_failures).toBe(5);
      expect(u!.totp_trusted_failures).toBe(5);
      expect(u!.totp_delay_until).not.toBeNull();
    });

  it("a trusted network passes a delay only under its own cap",
    async () => {
      const { ctx, a, m, row } = await trustedWorld("tcap", 50);
      for (let i = 0; i < 5; i++) {
        await login(ctx, `203.0.113.${i + 1}`, a.email, PASSWORD, "000000");
      }
      ctx.clock.advance(31_000);
      // A delay is running, and the trusted network may still try...
      for (let i = 0; i < 10; i++) {
        const r = await login(ctx, "198.51.100.10", a.email, PASSWORD,
          "000000");
        expect(r.status).toBe(401);
      }
      expect((await row())[0]!.totp_trusted_failures).toBe(10);
      // ...ten wrong codes, then it waits like everyone else.
      ctx.clock.advance(31_000);
      expect((await login(ctx, "198.51.100.10", a.email, PASSWORD,
        m.code())).status).toBe(401);
    });
});

describe("tables never forget live counts", () => {
  it("an address with a count keeps it through a flood of new ones",
    async () => {
      const ctx = await makeApp({ trustProxyHops: 1,
        authLimits: { perIpPerMinute: 2, maxKeys: 3 } });
      const a = await signup(ctx.app, "keep");
      expect((await login(ctx, "192.0.2.1", a.email)).status).toBe(200);
      for (let i = 0; i < 12; i++) {
        await login(ctx, `198.51.100.${i + 1}`, a.email);
      }
      expect((await login(ctx, "192.0.2.1", a.email)).status).toBe(200);
      expect((await login(ctx, "192.0.2.1", a.email)).status).toBe(429);
    });

  it("when pairs cannot be tracked they share a bucket that fails closed",
    async () => {
      const ctx = await makeApp({ trustProxyHops: 1,
        authLimits: { maxKeys: 2, freeAttempts: 2 } });
      const a = await signup(ctx.app, "bucket");
      // Two live pairs fill the table.
      await login(ctx, "192.0.2.1", a.email, WRONG);
      await login(ctx, "192.0.2.2", a.email, WRONG);
      ctx.logs.length = 0;
      for (let i = 0; i < 130; i++) {
        await login(ctx, `203.0.113.${i % 250 + 1}`, `n${i}@example.com`,
          WRONG);
      }
      const held = ctx.logs.filter((l) => l.event === "auth.login-held")
        .length;
      // 100 untracked pairs fit the shared bucket; the rest are held.
      expect(held).toBeGreaterThan(0);
      expect(held).toBeLessThan(40);
      expect((await login(ctx, "198.51.100.5", a.email)).status).toBe(401);
    });
});
