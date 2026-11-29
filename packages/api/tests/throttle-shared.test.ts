import { describe, expect, it } from "vitest";
import { withTenant } from "../src/db/tenant";
import { JOBS } from "../src/jobs/jobs";
import { rateLimit } from "../src/http/rate-limit";
import {
  call,
  makeApp,
  PASSWORD,
  signup,
  type Res,
} from "./helpers/test-app";
import { createTestDb } from "./helpers/test-db";

/**
 * The throttle counters and the letter limits live in the database,
 * so a second API instance, or a restart, sees the same counts.
 */
const xff = (ip: string) => ({ "x-forwarded-for": ip });
const WRONG = "wrong password!!";

type App = Awaited<ReturnType<typeof makeApp>>;

function login(ctx: App, ip: string, email: string, pw = PASSWORD)
  : Promise<Res> {
  return call(ctx.app, null, null, "POST", "/v1/auth/login",
    { email, password: pw }, xff(ip));
}

describe("two API instances on one database", () => {
  it("an address limit hit on A is a 429 on B, and survives a restart",
    async () => {
      const db = await createTestDb();
      const a = await makeApp({ db, trustProxyHops: 1,
        authLimits: { perIpPerMinute: 3 } });
      const b = await makeApp({ db, trustProxyHops: 1,
        authLimits: { perIpPerMinute: 3 } });
      const acct = await signup(a.app, "shared");
      for (let i = 0; i < 3; i++) {
        expect((await login(a, "192.0.2.1", acct.email)).status).toBe(200);
      }
      const onB = await login(b, "192.0.2.1", acct.email);
      expect(onB.status).toBe(429);
      expect(Number(onB.headers.get("retry-after"))).toBeGreaterThan(0);
      // A new process (a restart) starts with the same counts.
      const c = await makeApp({ db, trustProxyHops: 1,
        authLimits: { perIpPerMinute: 3 } });
      expect((await login(c, "192.0.2.1", acct.email)).status).toBe(429);
      // Another address is not affected, on any instance.
      expect((await login(b, "192.0.2.2", acct.email)).status).toBe(200);
      // The window ends with the clock the instance is given.
      c.clock.advance(61_000);
      expect((await login(c, "192.0.2.1", acct.email)).status).toBe(200);
    });

  it("a delay started on A holds on B for that address only",
    async () => {
      const db = await createTestDb();
      const a = await makeApp({ db, trustProxyHops: 1 });
      const b = await makeApp({ db, trustProxyHops: 1 });
      const acct = await signup(a.app, "pairshared");
      for (let i = 0; i < 5; i++) {
        await login(a, "203.0.113.9", acct.email, WRONG);
      }
      b.logs.length = 0;
      expect((await login(b, "203.0.113.9", acct.email)).status)
        .toBe(401);
      expect(b.logs.filter((l) => l.event === "auth.login-held"))
        .toHaveLength(1);
      expect((await login(b, "198.51.100.3", acct.email)).status)
        .toBe(200);
    });

  it("a signup limit and a failure limit are shared too", async () => {
    const db = await createTestDb();
    const opts = { db, trustProxyHops: 1,
      authLimits: { signupPerIpPerHour: 1, perIpFailures: 2 } };
    const a = await makeApp(opts);
    const b = await makeApp(opts);
    const go = (ctx: App, n: number) => call(ctx.app, null, null, "POST",
      "/v1/signup", { companyName: `Co ${n}`, email: `q${n}@example.com`,
        password: PASSWORD, displayName: "Q" }, xff("192.0.2.9"));
    expect((await go(a, 1)).status).toBe(201);
    expect((await go(b, 2)).status).toBe(429);
    for (let i = 0; i < 2; i++) {
      await login(a, "192.0.2.5", `ghost${i}@example.com`, WRONG);
    }
    expect((await login(b, "192.0.2.5", "ghost9@example.com")).status)
      .toBe(429);
  });
});

describe("what the table holds", () => {
  it("keys carry no email, and the runtime role cannot delete rows",
    async () => {
      const ctx = await makeApp({ trustProxyHops: 1 });
      const a = await signup(ctx.app, "digestonly");
      await login(ctx, "192.0.2.7", a.email, WRONG);
      const db = ctx.deps.db;
      const rows = await db.query<{ key: string }>(
        "SELECT key FROM throttle_counters");
      expect(rows.length).toBeGreaterThan(0);
      expect(JSON.stringify(rows)).not.toContain("digestonly");
      await expect(withTenant(db, { companyId: null, userId: null },
        (tx) => tx.query("DELETE FROM throttle_counters")))
        .rejects.toThrow();
    });

  it("the purge job clears spent counters and archives ended sessions",
    async () => {
      const ctx = await makeApp({ trustProxyHops: 1 });
      const a = await signup(ctx.app, "purged");
      await login(ctx, "192.0.2.8", a.email, WRONG);
      const count = async () => (await ctx.deps.db.query<{ n: bigint }>(
        "SELECT count(*) AS n FROM throttle_counters"))[0]!.n;
      const before = await count();
      expect(before).toBeGreaterThan(0n);
      const job = JOBS.find((j) => j.name === "throttle-purge")!;
      const enter = (t: Parameters<typeof withTenant>[1],
        fn: Parameters<typeof withTenant>[2]) =>
        withTenant(ctx.deps.db, t, fn);
      const { db: _db, ...hd } = ctx.deps;
      expect(await job.run(enter as never, hd)).toEqual({ counters: 0,
        sessions: 0 });
      expect(await count()).toBe(before);
      const live = async () => (await ctx.deps.db.query<{ n: bigint }>(
        "SELECT count(*) AS n FROM sessions"))[0]!.n;
      const archived = async () => (await ctx.deps.db.query<{ n: bigint }>(
        "SELECT count(*) AS n FROM sessions_archive"))[0]!.n;
      const sessionsBefore = await live();
      // A day on: every window and delay is over and the session from
      // signup (eight hours) has ended. LEDGER 24ak: it is moved to the
      // archive, not deleted, and nothing else is lost.
      ctx.clock.advance(86_400_000);
      const out = await job.run(enter as never, hd);
      expect(out.counters).toBe(Number(before));
      expect(out.sessions).toBeGreaterThan(0);
      expect(await count()).toBe(0n);
      expect(await live()).toBe(sessionsBefore - BigInt(out.sessions!));
      expect(await archived()).toBe(BigInt(out.sessions!));
      // Archived rows keep their columns, and cannot be changed or
      // removed even by the owner of the data.
      const [row] = await ctx.deps.db.query<{ user_id: string;
        mfa: boolean }>("SELECT user_id, mfa FROM sessions_archive");
      expect(row!.user_id).toBe(a.userId);
      await expect(ctx.deps.db.query("DELETE FROM sessions_archive"))
        .rejects.toThrow(/never changed or removed/);
      await expect(ctx.deps.db.query(
        "UPDATE sessions_archive SET mfa = true")).rejects.toThrow();
      // Running again moves nothing and loses nothing.
      expect((await job.run(enter as never, hd)).sessions).toBe(0);
      expect(await archived()).toBe(BigInt(out.sessions!));
    });
});

describe("the signed-in limits are shared", () => {
  it("a per-user limit counted on A refuses on B", async () => {
    const db = await createTestDb();
    const a = await makeApp({ db });
    const b = await makeApp({ db });
    const acct = await signup(a.app, "limited");
    const limit = { name: "demo", perUser: 2, perCompany: 5 };
    const hit = (ctx: App) => withTenant(db, { companyId: acct.companyId,
      userId: acct.userId }, (tx) => {
      const { db: _db, ...hd } = ctx.deps;
      return rateLimit(tx, hd, acct.companyId, acct.userId, limit);
    });
    // rateLimit returns the refusal (24ai): the gate throws it after
    // the count has committed.
    expect(await hit(a)).toBeNull();
    expect(await hit(b)).toBeNull();
    expect(await hit(a)).toMatchObject({ code: "RATE_LIMITED" });
    expect(await hit(b)).toMatchObject({ code: "RATE_LIMITED",
      retryAfterSeconds: expect.any(Number) });
  });
});
