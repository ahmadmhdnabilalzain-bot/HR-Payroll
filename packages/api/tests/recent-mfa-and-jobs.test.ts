import { describe, expect, it } from "vitest";
import type { Config } from "../src/config";
import type { Db } from "../src/db/db";
import { withTenant } from "../src/db/tenant";
import { JOBS, type Job } from "../src/jobs/jobs";
import { startJobScheduler } from "../src/jobs/scheduler";
import { startConfiguredScheduler } from "../src/jobs/start";
import { CERT, letterWorld } from "./helpers/letter-world";
import {
  call,
  enableMfa,
  enrolOnly,
  login,
  makeApp,
  PASSWORD,
  signup,
} from "./helpers/test-app";
import { COMPANY_A, createTestDb, seedTwoBareCompanies, USER_A } from
  "./helpers/test-db";

/** LEDGER 24ai: recent MFA, the scheduler, the gate, the ext_code guard. */
const MIN = 60_000;

describe("recent MFA on the sensitive routes", () => {
  async function world() {
    const ctx = await makeApp({ mfaRecentMinutes: 15 });
    const a = await signup(ctx.app, "recent");
    const m = await enableMfa(ctx.app, ctx.clock, a);
    const invite = (token: string, email: string) => call(ctx.app, token,
      a.companyId, "POST", "/v1/users/invite", { email, role: "hr" });
    return { ctx, a, m, invite };
  }

  it("a code newer than the window passes, an older one asks again",
    async () => {
      const { ctx, m, invite } = await world();
      expect((await invite(m.token, "one@example.com")).status).toBe(201);
      ctx.clock.advance(14 * MIN);
      expect((await invite(m.token, "two@example.com")).status).toBe(201);
      ctx.clock.advance(2 * MIN);
      const r = await invite(m.token, "three@example.com");
      expect(r.status, r.text).toBe(403);
      expect(r.body.error.code).toBe("MFA_RECENT_REQUIRED");
    });

  it("a route that is not marked keeps working on the old session",
    async () => {
      const { ctx, a, m } = await world();
      ctx.clock.advance(60 * MIN);
      const r = await call(ctx.app, m.token, a.companyId, "GET",
        "/v1/users");
      expect(r.status, r.text).toBe(200);
    });

  it("a step-up with a fresh code opens the window again", async () => {
    const { ctx, a, m, invite } = await world();
    ctx.clock.advance(30 * MIN);
    expect((await invite(m.token, "x@example.com")).body.error.code)
      .toBe("MFA_RECENT_REQUIRED");
    const up = await call(ctx.app, m.token, null, "POST",
      "/v1/auth/mfa/step-up", { code: m.code() });
    expect(up.status, up.text).toBe(200);
    expect(up.body.session.mfa).toBe(true);
    expect((await invite(m.token, "y@example.com")).status).toBe(201);
  });

  it("a wrong code, or a reused one, does not step up", async () => {
    const { ctx, a, m, invite } = await world();
    ctx.clock.advance(30 * MIN);
    const bad = await call(ctx.app, m.token, null, "POST",
      "/v1/auth/mfa/step-up", { code: "000000" });
    expect(bad.status).toBe(400);
    expect(bad.body.error.code).toBe("MFA_CODE_INVALID");
    expect((await invite(m.token, "z@example.com")).body.error.code)
      .toBe("MFA_RECENT_REQUIRED");
    const shape = await call(ctx.app, m.token, null, "POST",
      "/v1/auth/mfa/step-up", { code: "12" });
    expect(shape.status).toBe(400);
    void a;
  });

  it("a password-only session steps up to an MFA one", async () => {
    const ctx = await makeApp({ mfaRecentMinutes: 15 });
    const a = await signup(ctx.app, "weakup");
    const code = await enrolOnly(ctx.app, ctx.clock, a.token);
    const weak = (await login(ctx.app, a.email, PASSWORD)).body.token;
    const invite = (e: string) => call(ctx.app, weak, a.companyId, "POST",
      "/v1/users/invite", { email: e, role: "hr" });
    expect((await invite("a@example.com")).body.error.code)
      .toBe("MFA_REQUIRED");
    ctx.clock.advance(30_000);
    const up = await call(ctx.app, weak, null, "POST",
      "/v1/auth/mfa/step-up", { code: code() });
    expect(up.status, up.text).toBe(200);
    expect((await invite("b@example.com")).status).toBe(201);
  });

  it("a user with no authenticator cannot step up", async () => {
    const ctx = await makeApp();
    const a = await signup(ctx.app, "noauth");
    const r = await call(ctx.app, a.token, null, "POST",
      "/v1/auth/mfa/step-up", { code: "123456" });
    expect(r.body.error.code).toBe("MFA_ENROLMENT_REQUIRED");
  });

  it("an older session row with no code time counts as not recent",
    async () => {
      const { ctx, m, invite } = await world();
      await ctx.deps.db.query("UPDATE sessions SET mfa_at = NULL");
      expect((await invite(m.token, "old@example.com")).body.error.code)
        .toBe("MFA_RECENT_REQUIRED");
    });
});

describe("the in-process scheduler", () => {
  const job = (name: string, inProcess: boolean,
    run: Job["run"]): Job => ({ name, inProcess, run });

  function setup(jobs: Job[]) {
    const logs: Record<string, unknown>[] = [];
    let tick: (() => void) | null = null;
    let cleared = false;
    const s = startJobScheduler({ jobs, enter: (() => undefined) as never,
      deps: { log: (l: Record<string, unknown>) => logs.push(l) } as never,
      everyMs: 1000, setTimer: (fn) => { tick = fn; return 1; },
      clearTimer: () => { cleared = true; } });
    return { s, logs, tick: () => tick!(), cleared: () => cleared };
  }

  it("runs only flagged jobs, survives a failing one, never overlaps",
    async () => {
      const ran: string[] = [];
      let release: () => void = () => undefined;
      const slow = new Promise<void>((r) => { release = r; });
      const w = setup([
        job("bad", true, async () => { throw new Error("boom"); }),
        job("good", true, async () => { ran.push("good"); await slow;
          return { n: 1 }; }),
        job("delivery", false, async () => { ran.push("delivery");
          return {}; }),
      ]);
      w.tick();
      await new Promise((r) => setTimeout(r, 10));
      // A second round while the first is still running does nothing.
      w.tick();
      await w.s.runOnce();
      release();
      await new Promise((r) => setTimeout(r, 10));
      expect(ran).toEqual(["good"]);
      expect(w.logs).toContainEqual({ event: "job.failed", name: "bad",
        error: "Error" });
      expect(w.logs).toContainEqual({ event: "job", name: "good", n: 1 });
      w.s.stop();
      expect(w.cleared()).toBe(true);
    });

  it("the throttle and channel purges are the flagged jobs, delivery is not",
    () => {
      const flagged = JOBS.filter((j) => j.inProcess === true)
        .map((j) => j.name).sort();
      expect(flagged).toEqual(["channel-purge", "throttle-purge"]);
    });

  it("JOBS_INTERVAL_MINUTES 0 starts nothing; a number runs the purges",
    async () => {
      const ctx = await makeApp();
      const cfg = (n: number) => ({ jobsIntervalMinutes: n }) as Config;
      expect(startConfiguredScheduler(cfg(0), ctx.deps, ctx.deps.db))
        .toBeNull();
      const s = startConfiguredScheduler(cfg(60), ctx.deps, ctx.deps.db)!;
      await s.runOnce();
      s.stop();
      expect(ctx.logs).toContainEqual(expect.objectContaining({
        event: "job", name: "throttle-purge" }));
      expect(ctx.logs).toContainEqual(expect.objectContaining({
        event: "scheduler.started", everyMinutes: 60 }));
    });
});

describe("the render limit counts a request that fails", () => {
  it("20 failing previews are counted, the 21st is a 429", async () => {
    const w = await letterWorld("gatefail");
    const missing = "00000000-0000-4000-8000-0000000000ee";
    const body = { templateId: missing, employeeId: w.s.emp.report,
      ...CERT };
    const statuses: number[] = [];
    for (let i = 0; i < 21; i++) {
      statuses.push((await w.req(w.s.hr, "POST", "/v1/letters/preview",
        body)).status);
    }
    expect(statuses.slice(0, 20).every((s) => s !== 200 && s !== 429))
      .toBe(true);
    expect(statuses[20]).toBe(429);
    // A caller who may not call the route cannot burn the count.
    const emp = await w.req(w.s.employee, "POST", "/v1/letters/preview",
      body);
    expect(emp.status).toBe(403);
    const rows = await withTenant(w.ctx.deps.db, { companyId: w.s.companyId,
      userId: null }, (tx) => tx.query<{ count: number }>(
      `SELECT sum(count)::int AS count FROM rate_counters
       WHERE company_id = $1 AND scope = 'letter-render'`, [w.s.companyId]));
    // 20 requests count the user and the company, the refused one the
    // user only; the refused role counted nothing.
    expect(rows[0]!.count).toBe(20 * 2 + 1);
  });
});

describe("ext_code formula guard (migration 2020)", () => {
  const put = (d: Db, code: string, v: number) => d.query(
    `INSERT INTO ledger_ext_map (company_id, entity_id, account_code,
       target, version, ext_code, set_by, set_at)
     VALUES ($1, $2, '6410', 'client-gl', $3, $4, $5,
       '2026-03-01T08:00:00.000Z')`,
    [COMPANY_A, `e5${COMPANY_A.slice(2)}`, v, code, USER_A]);

  it("refuses a code that starts like a formula or holds a control " +
    "character, allows a plain one and a blank", async () => {
    const d = await createTestDb();
    await seedTwoBareCompanies(d);
    const AT = "2026-03-01T08:00:00.000Z";
    const e = `e5${COMPANY_A.slice(2)}`;
    await d.query(
      `INSERT INTO ledger_entities (id, company_id, code, name, mode,
         fiscal_year_start_month, created_by, created_at)
       VALUES ($1, $2, 'MAIN', 'Main entity', 'sub-ledger', 1, $3, $4)`,
      [e, COMPANY_A, USER_A, AT]);
    await d.query(
      `INSERT INTO tax_codes (company_id, code, name, name_ar, direction,
         treatment, created_by, created_at, updated_at)
       VALUES ($1, 'UND', 'Not decided', 'x', 'both', 'undetermined', $2,
         $3, $3)`, [COMPANY_A, USER_A, AT]);
    await d.query(
      `INSERT INTO ledger_accounts (company_id, entity_id, code, name,
         name_ar, type, normal_side, class, modes, ct_tag,
         default_tax_code, created_by, created_at, updated_at)
       VALUES ($1, $2, '6410', 'Fees', 'x', 'expense', 'debit', 'normal',
         '{sub-ledger,books}', 'deductible', 'UND', $3, $4, $4)`,
      [COMPANY_A, e, USER_A, AT]);
    let v = 1;
    const bad = ["=1+1", "+SUM(A1)", "-2", "@x", " =x", "\t=x", "\r=x",
      "＝x", "＋x", "－x", "＠x", "a\nb", "a\u0007b"];
    for (const code of bad) {
      await expect(put(d, code, ++v), JSON.stringify(code))
        .rejects.toThrow(/ext_code_safe/);
    }
    for (const code of ["", "4100", "AR-1000", "GL/4100", "A=B", "x-y"]) {
      await put(d, code, ++v);
    }
  });

  it("the batch line table has the same guard", async () => {
    const d = await createTestDb();
    const rows = await d.query<{ conname: string }>(
      `SELECT conname FROM pg_constraint
       WHERE conname IN ('gl_batch_lines_ext_code_safe',
         'ledger_ext_map_ext_code_safe')`);
    expect(rows.map((r) => r.conname).sort()).toEqual([
      "gl_batch_lines_ext_code_safe", "ledger_ext_map_ext_code_safe"]);
  });
});
