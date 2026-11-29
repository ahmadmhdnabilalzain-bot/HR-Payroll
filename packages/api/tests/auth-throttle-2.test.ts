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

/** Security review 2 and 3: throttling, and no lockout by a stranger. */
const xff = (ip: string) => ({ "x-forwarded-for": ip });
const WRONG = "wrong password!!";

function login(ctx: Awaited<ReturnType<typeof makeApp>>, ip: string,
  email: string, pw = PASSWORD, totp?: string): Promise<Res> {
  return call(ctx.app, null, null, "POST", "/v1/auth/login",
    { email, password: pw, ...(totp ? { totp } : {}) }, xff(ip));
}

const shape = (r: Res) => ({ status: r.status,
  error: { ...r.body.error, requestId: "" } });

describe("security events", () => {
  it("failed sign-ins are logged by user id, never with the email",
    async () => {
      const ctx = await makeApp({ trustProxyHops: 1 });
      const a = await signup(ctx.app, "events");
      ctx.logs.length = 0;
      await login(ctx, "192.0.2.40", a.email, WRONG);
      await login(ctx, "192.0.2.40", "ghost@example.com", WRONG);
      const failed = ctx.logs.filter((l) => l.event === "auth.login-failed");
      expect(failed).toEqual([
        expect.objectContaining({ userId: a.userId, ip: "192.0.2.40" }),
        expect.objectContaining({ userId: null, ip: "192.0.2.40" }),
      ]);
      expect(JSON.stringify(ctx.logs)).not.toContain(a.email);
      expect(JSON.stringify(ctx.logs)).not.toContain("ghost@");
    });

  it("a delay, an address limit and an attack on one account are logged",
    async () => {
      const ctx = await makeApp({ trustProxyHops: 1,
        authLimits: { perIpPerMinute: 8, accountAlertFailures: 6 } });
      const a = await signup(ctx.app, "alarm");
      ctx.logs.length = 0;
      for (let i = 0; i < 10; i++) await login(ctx, "192.0.2.50", a.email,
        WRONG);
      for (let i = 0; i < 3; i++) await login(ctx, "192.0.2.51", a.email,
        WRONG);
      const events = new Set(ctx.logs.map((l) => l.event));
      expect(events).toContain("auth.login-held");
      expect(events).toContain("auth.ip-throttled");
      expect(ctx.logs.filter((l) => l.event === "auth.account-under-attack"))
        .toEqual([expect.objectContaining({ userId: a.userId })]);
    });

  it("a wrong code counts as a failure, a right one signs in", async () => {
    const ctx = await makeApp({ trustProxyHops: 1 });
    const a = await signup(ctx.app, "totp");
    const m = await enableMfa(ctx.app, ctx.clock, a);
    expect((await login(ctx, "192.0.2.60", a.email, PASSWORD, "000000"))
      .status).toBe(401);
    ctx.clock.advance(30_000);
    expect((await login(ctx, "192.0.2.60", a.email, PASSWORD, m.code()))
      .status).toBe(200);
  });
});

describe("the hash gate", () => {
  it("runs `max` at once, queues `queue` and refuses the rest", async () => {
    const slot = scryptGate(2, 2);
    const gates: (() => void)[] = [];
    const hold = () => new Promise<void>((r) => gates.push(r));
    const started: number[] = [];
    const job = (n: number) => slot(async () => {
      started.push(n);
      await hold();
      return n;
    });
    const tick = () => new Promise((r) => setTimeout(r, 0));
    const all = [0, 1, 2, 3].map(job);
    await tick();
    expect(started).toEqual([0, 1]);
    await expect(job(4)).rejects.toMatchObject({ code: "RATE_LIMITED" });
    gates.shift()!();
    await all[0];
    await tick();
    expect(started).toEqual([0, 1, 2]);
    for (let i = 0; i < 6; i++) {
      await tick();
      while (gates.length > 0) gates.shift()!();
    }
    for (const p of all) await p;
    expect(started).toEqual([0, 1, 2, 3]);
  });
});

describe("addresses are grouped by network", () => {
  it("IPv6 within a /64 is one key; IPv4-mapped is the IPv4 form", () => {
    expect(networkOf("2001:db8:1:2:aaaa:bbbb:cccc:dddd"))
      .toBe(networkOf("2001:db8:1:2::1"));
    expect(networkOf("2001:db8:1:2::1")).not.toBe(networkOf("2001:db8:1:3::1"));
    expect(networkOf("::ffff:192.0.2.7")).toBe("192.0.2.7");
    expect(networkOf("::ffff:c000:207")).toBe("192.0.2.7");
    expect(networkOf("192.0.2.7")).toBe("192.0.2.7");
    expect(networkOf("not an address")).toBe("unknown");
  });

  it("rotating the low 64 bits does not dodge the delay", async () => {
    const ctx = await makeApp({ trustProxyHops: 1 });
    const a = await signup(ctx.app, "v6");
    for (let i = 0; i < 5; i++) {
      await login(ctx, `2001:db8:5:5:${i}:${i}:${i}:${i + 1}`, a.email, WRONG);
    }
    const held = await login(ctx, "2001:db8:5:5:ffff::9", a.email);
    expect(held.status).toBe(401);
    expect(ctx.logs.filter((l) => l.event === "auth.login-held"))
      .toHaveLength(1);
    // The mapped form of an IPv4 address shares that address's key.
    for (let i = 0; i < 5; i++) await login(ctx, "198.51.100.4", a.email,
      WRONG);
    expect((await login(ctx, "::ffff:198.51.100.4", a.email)).status)
      .toBe(401);
    expect((await login(ctx, "198.51.100.200", a.email)).status).toBe(200);
  });
});
