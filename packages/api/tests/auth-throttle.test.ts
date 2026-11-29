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
