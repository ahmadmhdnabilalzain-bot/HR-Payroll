import { describe, expect, it } from "vitest";
import { runDueExports } from "../src/db/report-jobs";
import { withTenant } from "../src/db/tenant";
import { seedCompany, type Seeded } from "./helpers/seed";
import { call, makeApp } from "./helpers/test-app";

type Ctx = Awaited<ReturnType<typeof makeApp>>;
const START = "2026-04-01T08:00:00.000Z";
const DUE = new Date("2026-04-05T08:00:00.000Z");

async function scheduled(ctx: Ctx, s: Seeded) {
  const spec = { dataset: "headcount", columns: ["period", "active"],
    filters: { periodMode: "last-closed-month" } };
  const d = await call(ctx.app, s.hr.token, s.companyId, "POST",
    "/v1/report-definitions", { name: "Headcount", spec });
  const r = await call(ctx.app, s.hr.token, s.companyId, "POST",
    "/v1/report-schedules", { definitionId: d.body.id,
      cadence: { kind: "monthly", day: 5 }, format: "csv" });
  if (r.status !== 201) throw new Error(r.text);
  return r.body as { id: string; nextRunOn: string };
}

const enterOf = (ctx: Ctx) => <T>(t: { companyId: string | null;
  userId: string | null }, fn: (tx: any) => Promise<T>) =>
  withTenant(ctx.deps.db, t, fn);

const exportsOf = (ctx: Ctx, c: string) => withTenant(ctx.deps.db,
  { companyId: c, userId: null }, (tx) => tx.query<{ company_id: string;
    schedule_id: string; file_id: string | null }>(
    "SELECT company_id, schedule_id, file_id FROM report_exports"));

describe("scheduled report exports", () => {
  it("schedule_runs_once_per_day", async () => {
    const ctx = await makeApp({ start: START });
    const s = await seedCompany(ctx, "job1");
    const sch = await scheduled(ctx, s);
    expect(sch.nextRunOn).toBe("2026-04-05");
    expect((await runDueExports(enterOf(ctx), ctx.deps)).ran).toBe(0);
    ctx.clock.now = DUE;
    expect((await runDueExports(enterOf(ctx), ctx.deps)).ran).toBe(1);
    await runDueExports(enterOf(ctx), ctx.deps);
    await Promise.all([runDueExports(enterOf(ctx), ctx.deps),
      runDueExports(enterOf(ctx), ctx.deps)]);
    const rows = await exportsOf(ctx, s.companyId);
    expect(rows.length).toBe(1);
    expect(rows[0]!.file_id).not.toBeNull();
    const [next] = await withTenant(ctx.deps.db, { companyId: s.companyId,
      userId: null }, (tx) => tx.query<{ next_run_on: string }>(
      "SELECT next_run_on FROM report_schedules"));
    expect(next!.next_run_on).toBe("2026-05-05");
  });

  it("schedule_paused_when_creator_demoted", async () => {
    const ctx = await makeApp({ start: START });
    const s = await seedCompany(ctx, "job2");
    await scheduled(ctx, s);
    const r = await call(ctx.app, s.owner.token, s.companyId, "PATCH",
      `/v1/users/${s.hr.userId}`, { role: "employee" });
    expect(r.status, r.text).toBe(200);
    ctx.clock.now = DUE;
    const out = await runDueExports(enterOf(ctx), ctx.deps);
    expect(out).toEqual({ ran: 0, paused: 1, skipped: 0 });
    expect(await exportsOf(ctx, s.companyId)).toEqual([]);
    const [row] = await withTenant(ctx.deps.db, { companyId: s.companyId,
      userId: null }, (tx) => tx.query<{ active: boolean;
        paused_reason: string }>(
      "SELECT active, paused_reason FROM report_schedules"));
    expect(row).toEqual({ active: false,
      paused_reason: "creator-not-allowed" });
  });

  it("job_crosses_tenants_without_leak", async () => {
    const ctx = await makeApp({ start: START });
    const a = await seedCompany(ctx, "joba");
    const b = await seedCompany(ctx, "jobb");
    await scheduled(ctx, a);
    await scheduled(ctx, b);
    ctx.clock.now = DUE;
    expect((await runDueExports(enterOf(ctx), ctx.deps)).ran).toBe(2);
    const ea = await exportsOf(ctx, a.companyId);
    expect(ea.length).toBe(1);
    expect(ea.every((x) => x.company_id === a.companyId)).toBe(true);
    const files = await withTenant(ctx.deps.db, { companyId: b.companyId,
      userId: null }, (tx) => tx.query<{ company_id: string }>(
      "SELECT company_id FROM files"));
    expect(files.map((f) => f.company_id)).toEqual([b.companyId]);
  });

  it("due function returns ids only, owned by payroll_jobs", async () => {
    const ctx = await makeApp({ start: START });
    const a = await seedCompany(ctx, "jobc");
    const b = await seedCompany(ctx, "jobd");
    await scheduled(ctx, a);
    await scheduled(ctx, b);
    const rows = await withTenant(ctx.deps.db, { companyId: null,
      userId: null }, (tx) => tx.query<Record<string, unknown>>(
      "SELECT * FROM due_report_schedules('2026-04-05')"));
    expect(rows.length).toBe(2);
    expect(Object.keys(rows[0]!).sort()).toEqual(["company_id",
      "schedule_id"]);
    const [own] = await ctx.deps.db.query<{ owner: string;
      bypass: boolean }>(`SELECT r.rolname AS owner,
        r.rolbypassrls AS bypass FROM pg_proc p
      JOIN pg_roles r ON r.oid = p.proowner
      WHERE p.proname = 'due_report_schedules'`);
    expect(own).toEqual({ owner: "payroll_jobs", bypass: true });
    const grants = await ctx.deps.db.query<{ table_name: string;
      privilege_type: string }>(`SELECT table_name, privilege_type
      FROM information_schema.role_table_grants
      WHERE grantee = 'payroll_jobs'`);
    expect(grants).toEqual([{ table_name: "report_schedules",
      privilege_type: "SELECT" }]);
    const [app] = await ctx.deps.db.query<{ b: boolean }>(
      "SELECT rolbypassrls AS b FROM pg_roles WHERE rolname = 'payroll_app'");
    expect(app!.b).toBe(false);
  });
});
