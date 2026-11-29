import { afterAll, describe, expect, it } from "vitest";
import { withTenant } from "../src/db/tenant";
import { JOBS } from "../src/jobs/jobs";
import { ADMIN_URL, closeAll, freshPgPair } from "./helpers/pg-env";
import { call, makeApp, PASSWORD, signup } from "./helpers/test-app";

/**
 * The shared throttle on real PostgreSQL with a non-superuser runtime
 * role: races that pglite (one connection) cannot show.
 */
const xff = { "x-forwarded-for": "192.0.2.77" };
const login = (app: Parameters<typeof call>[0], email: string, pw: string) =>
  call(app, null, null, "POST", "/v1/auth/login",
    { email, password: pw }, xff);

describe.skipIf(!ADMIN_URL)("shared throttle, real PostgreSQL", () => {
  afterAll(closeAll);

  it("30 parallel sign-ins over two instances: exactly the limit pass",
    async () => {
      const { db } = await freshPgPair(8);
      const opts = { db, trustProxyHops: 1,
        authLimits: { perIpPerMinute: 5 } };
      const a = await makeApp(opts);
      const b = await makeApp(opts);
      const acct = await signup(a.app, "pgrace");
      const rs = await Promise.all(Array.from({ length: 30 }, (_, i) =>
        login((i % 2 === 0 ? a : b).app, acct.email, PASSWORD)));
      const ok = rs.filter((r) => r.status === 200).length;
      const limited = rs.filter((r) => r.status === 429).length;
      expect(ok).toBe(5);
      expect(limited).toBe(25);
    });

  it("20 parallel wrong passwords over two instances: 5 counted, 15 held",
    async () => {
      const { db } = await freshPgPair(8);
      const a = await makeApp({ db, trustProxyHops: 1 });
      const b = await makeApp({ db, trustProxyHops: 1 });
      const acct = await signup(a.app, "pgpair");
      const rs = await Promise.all(Array.from({ length: 20 }, (_, i) =>
        login((i % 2 === 0 ? a : b).app, acct.email, "wrong password!!")));
      expect(rs.every((r) => r.status === 401)).toBe(true);
      const held = [...a.logs, ...b.logs]
        .filter((l) => l.event === "auth.login-held").length;
      expect(held).toBe(15);
    });

  it("the purge job runs as the runtime role and removes spent rows",
    async () => {
      const { db } = await freshPgPair(4);
      const ctx = await makeApp({ db, trustProxyHops: 1 });
      const acct = await signup(ctx.app, "pgpurge");
      await login(ctx.app, acct.email, "wrong password!!");
      const count = async () => (await withTenant(db, { companyId: null,
        userId: null }, (tx) => tx.query<{ n: bigint }>(
        "SELECT count(*) AS n FROM throttle_counters")))[0]!.n;
      expect(await count()).toBeGreaterThan(0n);
      ctx.clock.advance(2 * 86_400_000);
      const job = JOBS.find((j) => j.name === "throttle-purge")!;
      const { db: _db, ...hd } = ctx.deps;
      const out = await job.run((t, fn) => withTenant(db, t, fn), hd);
      expect(out.counters).toBeGreaterThan(0);
      expect(await count()).toBe(0n);
    });
});
