import { describe, expect, it } from "vitest";
import { withTenant } from "../src/db/tenant";
import { JOBS } from "../src/jobs/jobs";
import { startJobScheduler } from "../src/jobs/scheduler";
import { ADMIN_URL, freshPgPair } from "./helpers/pg-env";
import { call, makeApp, PASSWORD, signup } from "./helpers/test-app";

/**
 * The throttle-purge job as the scheduler runs it, on real PostgreSQL
 * with the non-superuser runtime role: spent counters are cleared and
 * an ended session is moved to `sessions_archive`, never deleted.
 */
describe.skipIf(!ADMIN_URL)("throttle-purge via the scheduler, real PG",
  () => {
    it("clears spent counters and archives the ended session", async () => {
      const { db, admin } = await freshPgPair(4);
      const ctx = await makeApp({ db, trustProxyHops: 1 });
      const acct = await signup(ctx.app, "pgsched");
      const wrong = await call(ctx.app, null, null, "POST",
        "/v1/auth/login", { email: acct.email, password: "wrong password!!" },
        { "x-forwarded-for": "192.0.2.91" });
      expect(wrong.status).toBe(401);
      expect(PASSWORD).not.toBe("wrong password!!");
      const n = async (table: string) => Number((await admin.query<
        { n: bigint }>(`SELECT count(*) AS n FROM ${table}`))[0]!.n);
      const counters = await n("throttle_counters");
      const live = await n("sessions");
      expect(counters).toBeGreaterThan(0);
      expect(live).toBeGreaterThan(0);
      expect(await n("sessions_archive")).toBe(0);

      const { db: _db, ...hd } = ctx.deps;
      const sched = startJobScheduler({ jobs: JOBS, deps: hd,
        enter: (t, fn) => withTenant(db, t, fn), everyMs: 3_600_000,
        setTimer: () => 0, clearTimer: () => undefined });
      // Nothing is spent yet: a round loses nothing.
      await sched.runOnce();
      expect(await n("throttle_counters")).toBe(counters);
      expect(await n("sessions")).toBe(live);

      // A day on, every window is over and the signup session
      // (eight hours) has ended.
      ctx.clock.advance(86_400_000);
      await sched.runOnce();
      sched.stop();
      const ran = ctx.logs.filter((l) => l.event === "job"
        && l.name === "throttle-purge").at(-1)!;
      expect(ran.counters).toBe(counters);
      expect(ran.sessions).toBe(live);
      expect(await n("throttle_counters")).toBe(0);
      expect(await n("sessions")).toBe(0);
      expect(await n("sessions_archive")).toBe(live);
      const [row] = await admin.query<{ user_id: string }>(
        "SELECT user_id FROM sessions_archive");
      expect(row!.user_id).toBe(acct.userId);
    });
  });
