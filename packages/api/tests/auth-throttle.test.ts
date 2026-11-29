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

describe("sign-in answers one way", () => {
  it("unknown, wrong, delayed and SSO-only all answer 401 alike",
    async () => {
      const ctx = await makeApp({ trustProxyHops: 1 });
      const a = await signup(ctx.app, "uni");
      const sso = await signup(ctx.app, "ssoonly");
      await withTenant(ctx.deps.db, { companyId: null, userId: null },
        (tx) => tx.query("UPDATE users SET password_hash = NULL " +
          "WHERE id = $1", [sso.userId]));
      const unknown = await login(ctx, "10.0.0.1", "nobody@example.com");
      const wrong = await login(ctx, "10.0.0.1", a.email, WRONG);
      const ssoOnly = await login(ctx, "10.0.0.1", sso.email);
      for (let i = 0; i < 6; i++) await login(ctx, "10.0.0.9", a.email, WRONG);
      const held = await login(ctx, "10.0.0.9", a.email, PASSWORD);
      for (const r of [unknown, wrong, ssoOnly, held]) {
        expect(r.status, r.text).toBe(401);
        expect(r.body.error.code).toBe("INVALID_CREDENTIALS");
        expect(shape(r)).toEqual(shape(unknown));
      }
    });

  it("every failure burns one password hash, a delayed one too",
    async () => {
      const ctx = await makeApp({ trustProxyHops: 1 });
      const a = await signup(ctx.app, "burn");
      const sso = await signup(ctx.app, "burnsso");
      await withTenant(ctx.deps.db, { companyId: null, userId: null },
        (tx) => tx.query("UPDATE users SET password_hash = NULL " +
          "WHERE id = $1", [sso.userId]));
      const spy = vi.spyOn(password, "verifyPassword");
      try {
        const count = async (run: () => Promise<Res>) => {
          spy.mockClear();
          await run();
          return spy.mock.calls.length;
        };
        expect(await count(() => login(ctx, "10.0.1.1", "x@example.com")))
          .toBe(1);
        expect(await count(() => login(ctx, "10.0.1.1", a.email, WRONG)))
          .toBe(1);
        expect(await count(() => login(ctx, "10.0.1.1", sso.email)))
          .toBe(1);
        for (let i = 0; i < 5; i++) await login(ctx, "10.0.1.2", a.email,
          WRONG);
        expect(await count(() => login(ctx, "10.0.1.2", a.email)))
          .toBe(1);
      } finally {
        spy.mockRestore();
      }
    });
});

describe("a stranger cannot lock the account", () => {
  it("many wrong guesses from one address leave other addresses in",
    async () => {
      const ctx = await makeApp({ trustProxyHops: 1 });
      const a = await signup(ctx.app, "victim");
      for (let i = 0; i < 30; i++) {
        expect((await login(ctx, "203.0.113.7", a.email, WRONG)).status)
          .toBe(401);
      }
      const attacker = await login(ctx, "203.0.113.7", a.email);
      expect(attacker.status).toBe(401);
      const real = await login(ctx, "198.51.100.2", a.email);
      expect(real.status, real.text).toBe(200);
    });

  it("the delay grows, ends with time, and a success resets it",
    async () => {
      const ctx = await makeApp({ trustProxyHops: 1 });
      const a = await signup(ctx.app, "delay");
      const ip = "203.0.113.20";
      for (let i = 0; i < 5; i++) await login(ctx, ip, a.email, WRONG);
      expect((await login(ctx, ip, a.email)).status).toBe(401);
      ctx.clock.advance(61_000);
      // The second delay is two minutes: one minute is not enough.
      expect((await login(ctx, ip, a.email, WRONG)).status).toBe(401);
      ctx.clock.advance(61_000);
      expect((await login(ctx, ip, a.email)).status).toBe(401);
      ctx.clock.advance(61_000);
      expect((await login(ctx, ip, a.email)).status).toBe(200);
      // A success forgot the guesses: five free attempts again.
      for (let i = 0; i < 4; i++) await login(ctx, ip, a.email, WRONG);
      expect((await login(ctx, ip, a.email)).status).toBe(200);
    });

  it("the account is never locked in the database by sign-in",
    async () => {
      const ctx = await makeApp({ trustProxyHops: 1 });
      const a = await signup(ctx.app, "nolock");
      for (let i = 0; i < 12; i++) await login(ctx, "203.0.113.30", a.email,
        WRONG);
      const rows = await withTenant(ctx.deps.db, { companyId: null,
        userId: null }, (tx) => tx.query<{ failed_logins: number;
        locked_until: string | null }>(
        "SELECT failed_logins, locked_until FROM users WHERE id = $1",
        [a.userId]));
      expect(rows).toEqual([{ failed_logins: 0, locked_until: null }]);
    });

  it("X-Forwarded-For is ignored unless proxies are trusted",
    async () => {
      const ctx = await makeApp();
      const a = await signup(ctx.app, "spoof");
      for (let i = 0; i < 8; i++) await login(ctx, `1.2.3.${i}`, a.email,
        WRONG);
      // Every request shares one address: the pair is delayed.
      expect((await login(ctx, "9.9.9.9", a.email)).status).toBe(401);
    });
});

describe("the address limits", () => {
  it("login is limited per address with Retry-After, and recovers",
    async () => {
      const ctx = await makeApp({ trustProxyHops: 1,
        authLimits: { perIpPerMinute: 3 } });
      const a = await signup(ctx.app, "perip");
      for (let i = 0; i < 3; i++) {
        expect((await login(ctx, "192.0.2.1", a.email)).status).toBe(200);
      }
      const over = await login(ctx, "192.0.2.1", a.email);
      expect(over.status).toBe(429);
      expect(over.body.error.code).toBe("RATE_LIMITED");
      expect(Number(over.headers.get("retry-after"))).toBeGreaterThan(0);
      expect((await login(ctx, "192.0.2.2", a.email)).status).toBe(200);
      ctx.clock.advance(61_000);
      expect((await login(ctx, "192.0.2.1", a.email)).status).toBe(200);
    });

  it("failed sign-ins on many accounts from one address stop at 429",
    async () => {
      const ctx = await makeApp({ trustProxyHops: 1,
        authLimits: { perIpFailures: 4 } });
      for (let i = 0; i < 4; i++) {
        expect((await login(ctx, "192.0.2.5", `n${i}@example.com`)).status)
          .toBe(401);
      }
      expect((await login(ctx, "192.0.2.5", "n9@example.com")).status)
        .toBe(429);
    });

  it("signup is limited per address per hour", async () => {
    const ctx = await makeApp({ trustProxyHops: 1,
      authLimits: { signupPerIpPerHour: 2 } });
    const go = (n: number) => call(ctx.app, null, null, "POST",
      "/v1/signup", { companyName: `Co ${n}`, email: `s${n}@example.com`,
        password: PASSWORD, displayName: "S" }, xff("192.0.2.9"));
    expect((await go(1)).status).toBe(201);
    expect((await go(2)).status).toBe(201);
    const over = await go(3);
    expect(over.status).toBe(429);
    expect(over.body.error.code).toBe("RATE_LIMITED");
  });

  it("accept-invite is limited per address before it hashes", async () => {
    const ctx = await makeApp({ trustProxyHops: 1,
      authLimits: { perIpPerMinute: 2 } });
    const spy = vi.spyOn(password, "hashPassword");
    try {
      const tok = `${"0".repeat(8)}-0000-4000-8000-${"0".repeat(12)}.x`;
      const go = () => call(ctx.app, null, null, "POST",
        "/v1/auth/accept-invite", { setupToken: tok, password: PASSWORD,
          displayName: "X" }, xff("192.0.2.30"));
      await go();
      await go();
      spy.mockClear();
      expect((await go()).status).toBe(429);
      expect(spy).not.toHaveBeenCalled();
    } finally {
      spy.mockRestore();
    }
  });
});

describe("signup does not say an email is taken", () => {
  it("answers without EMAIL_TAKEN, after the same hashing, and adds nothing",
    async () => {
      const ctx = await makeApp();
      const a = await signup(ctx.app, "taken");
      const hashed = vi.spyOn(password, "hashPassword");
      try {
        const r = await call(ctx.app, null, null, "POST", "/v1/signup", {
          companyName: "Other", email: a.email.toUpperCase(),
          password: PASSWORD, displayName: "X" });
        expect(r.status).toBe(400);
        expect(r.body.error.code).not.toBe("EMAIL_TAKEN");
        expect(r.text).not.toMatch(/taken|already|exists/i);
        expect(hashed).toHaveBeenCalledTimes(1);
      } finally {
        hashed.mockRestore();
      }
      const companies = await withTenant(ctx.deps.db, { companyId: null,
        userId: a.userId }, (tx) => tx.query("SELECT 1 FROM memberships " +
        "WHERE user_id = $1", [a.userId]));
      expect(companies).toHaveLength(1);
    });
});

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
