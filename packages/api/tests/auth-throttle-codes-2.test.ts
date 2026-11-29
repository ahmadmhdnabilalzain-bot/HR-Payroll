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
      // The flooding prefix has used up its share; another prefix has not.
      expect((await login(ctx, "203.0.113.250", a.email)).status).toBe(401);
      expect((await login(ctx, "198.51.100.5", a.email)).status).toBe(200);
    });
});

describe("overflow is per network prefix", () => {
  it("a flood from one prefix does not block a fresh legitimate prefix",
    async () => {
      const ctx = await makeApp({ trustProxyHops: 1,
        authLimits: { maxKeys: 8, freeAttempts: 2, perIpPerMinute: 2 } });
      const a = await signup(ctx.app, "prefix");
      // One /24 floods with hot entries: the tables fill and its own
      // overflow share runs out.
      let refused = 0;
      for (let i = 0; i < 400; i++) {
        const r = await login(ctx, `203.0.113.${i % 250 + 1}`,
          `f${i}@example.com`, WRONG);
        if (r.status === 429 || r.status === 401) refused++;
      }
      expect(refused).toBe(400);
      // A fresh address in another prefix signs in.
      expect((await login(ctx, "198.51.100.20", a.email)).status)
        .toBe(200);
      // And so does a fresh IPv6 /64.
      expect((await login(ctx, "2001:db8:9:9::1", a.email)).status)
        .toBe(200);
    });
});
