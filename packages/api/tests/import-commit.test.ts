import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { ApiError } from "../src/http/errors";
import { IMPORT_SERVICES } from "../src/import/apply-services";
import { balanceFor } from "../src/leave/balances";
import { withTenant } from "../src/db/tenant";
import {
  committed,
  imp,
  importWorld,
  sql,
  validated,
  type Ctx,
} from "./helpers/import-world";
import { SENTINELS, type Seeded } from "./helpers/seed";
import { call } from "./helpers/test-app";

const HEAD = "Emp No,Name,Job,Nationality,Class,Joined\n";
const row = (n: string) =>
  `${n},Imported ${n},Clerk,IN,expat-full-time,2024-01-01\n`;
const three = (p: string) => HEAD + row(`${p}1`) + row(`${p}2`) +
  row(`${p}3`);

describe("import commit", () => {
  let ctx: Ctx;
  let s: Seeded;
  beforeAll(async () => {
    ({ ctx, s } = await importWorld("imcom"));
  });
  afterEach(() => vi.restoreAllMocks());
  const commit = (id: string, planHash: string) => imp(ctx, s.hr.token,
    s.companyId, "POST", `/${id}/commit`, { planHash });
  const countOf = async (where: string) => Number((await sql(ctx,
    s.companyId, `SELECT count(*) AS n FROM ${where}`))[0]!.n);

  it("commit_creates_with_audit", async () => {
    const v = await validated(ctx, s.hr.token, s.companyId, "employees",
      three("A-"));
    const r = await commit(v.id, v.planHash);
    expect(r.status, r.text).toBe(200);
    expect(r.body.status).toBe("committed");
    expect(await countOf(`employees WHERE import_batch_id = '${v.id}'`))
      .toBe(3);
    expect(await countOf(`audit_events WHERE action = 'employee.created'
      AND entity_id IN (SELECT id FROM employees
        WHERE import_batch_id = '${v.id}')`)).toBe(3);
    expect(await countOf(`audit_events WHERE action = 'import.committed'
      AND entity_id = '${v.id}'`)).toBe(1);
    // commit_twice_refused
    const again = await commit(v.id, v.planHash);
    expect(again.status).toBe(409);
    expect(again.body.error.code).toBe("IMPORT_NOT_VALIDATED");
  });

  it("commit_plan_changed", async () => {
    const v = await validated(ctx, s.hr.token, s.companyId, "employees",
      three("B-"));
    const before = await countOf("employees");
    const e = await call(ctx.app, s.hr.token, s.companyId, "POST",
      "/v1/employees", { number: "B-2", fullName: "Made By Hand",
        jobTitle: "Clerk", nationality: "IN",
        workerClass: "expat-full-time", joiningDate: "2024-01-01" });
    expect(e.status).toBe(201);
    const r = await commit(v.id, v.planHash);
    expect(r.status).toBe(409);
    expect(r.body.error.code).toBe("IMPORT_PLAN_CHANGED");
    expect(await countOf("employees")).toBe(before + 1);
  });

  it("commit_salary_update", async () => {
    const id = s.emp.report2;
    const v0 = (await sql<{ v: number }>(ctx, s.companyId,
      "SELECT salary_version AS v FROM employees WHERE id = $1",
      [id]))[0]!.v;
    const csv = "Emp No,Code,Label,Amount,Bucket\n" +
      "E-3,basic,Basic,5000.00,fixed\nE-3,housing,Housing,1600.00,housing\n";
    const batch = await committed(ctx, s.hr.token, s.companyId, "salaries",
      csv);
    const v1 = (await sql<{ v: number }>(ctx, s.companyId,
      "SELECT salary_version AS v FROM employees WHERE id = $1",
      [id]))[0]!.v;
    expect(Number(v1)).toBe(Number(v0) + 1);
    const view = await call(ctx.app, s.owner.token, s.companyId, "GET",
      `/v1/employees/${id}`);
    expect(view.text).toContain("5000.00");
    const rows = await sql(ctx, s.companyId,
      "SELECT before_enc FROM import_rows WHERE batch_id = $1", [batch]);
    expect(rows.length).toBe(1);
    expect(JSON.stringify(rows)).not.toContain(SENTINELS.report2.salary);
    expect(rows[0]!.before_enc).not.toBeNull();
  });

  it("commit_leave_balance", async () => {
    const lt = await call(ctx.app, s.hr.token, s.companyId, "POST",
      "/v1/leave-types", { name: "Annual", paid: true, annualDays: 20 });
    await committed(ctx, s.hr.token, s.companyId, "leave-balances",
      "Emp No,Leave Type,Year,Remaining\nE-2,Annual,2026,25\n");
    const b = await withTenant(ctx.deps.db, { companyId: s.companyId,
      userId: null }, (tx) => balanceFor(tx, s.companyId, s.emp.report,
      lt.body.id, 2026));
    expect(b.remainingDays).toBe(25);
  });

  it("commit_attendance_overnight", async () => {
    const batch = await committed(ctx, s.hr.token, s.companyId,
      "attendance", "Emp No,Date,Clock In,Clock Out\n" +
      "E-4,2026-03-01,21:00,05:00\n");
    const [a] = await sql(ctx, s.companyId,
      `SELECT clock_in, clock_out, minutes, source FROM attendance
       WHERE import_batch_id = $1`, [batch]);
    expect(a).toMatchObject({ clock_in: "2026-03-01T17:00:00.000Z",
      clock_out: "2026-03-02T01:00:00.000Z", minutes: 480, source: "hr" });
  });

  it("commit_concurrent_once", async () => {
    const v = await validated(ctx, s.hr.token, s.companyId, "employees",
      three("C-"));
    const rs = await Promise.all([commit(v.id, v.planHash),
      commit(v.id, v.planHash)]);
    expect(rs.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(await countOf(`employees WHERE number LIKE 'C-%'`)).toBe(3);
  });

  it("commit_all_or_nothing", async () => {
    const v = await validated(ctx, s.hr.token, s.companyId, "employees",
      three("D-"));
    const real = IMPORT_SERVICES.createEmployee;
    let n = 0;
    vi.spyOn(IMPORT_SERVICES, "createEmployee").mockImplementation(
      async (c, body) => {
        n += 1;
        if (n === 3) throw new ApiError("EMPLOYEE_NUMBER_TAKEN");
        return real(c, body);
      });
    const r = await commit(v.id, v.planHash);
    expect(r.status).toBe(409);
    expect(r.body.error).toMatchObject({ code: "IMPORT_APPLY_FAILED",
      detail: { row: "4", code: "EMPLOYEE_NUMBER_TAKEN" } });
    expect(await countOf(`employees WHERE number LIKE 'D-%'`)).toBe(0);
  });

  it("payroll_results_not_committable", async () => {
    const v = await validated(ctx, s.hr.token, s.companyId,
      "payroll-results", "Emp No,Gross,Net\nE-1,2611.11,2611.11\n");
    const r = await commit(v.id, v.planHash);
    expect(r.status).toBe(409);
    expect(r.body.error.code).toBe("IMPORT_KIND_NOT_COMMITTABLE");
  });
});
