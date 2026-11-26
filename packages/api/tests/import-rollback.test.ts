import { beforeAll, describe, expect, it } from "vitest";
import { withTenant } from "../src/db/tenant";
import { balanceFor } from "../src/leave/balances";
import {
  committed,
  imp,
  importWorld,
  sql,
  type Ctx,
} from "./helpers/import-world";
import {
  march,
  postRun,
  SENTINELS,
  type Seeded,
} from "./helpers/seed";
import { call, login, PASSWORD, signup } from "./helpers/test-app";

const HEAD = "Emp No,Name,Job,Nationality,Class,Joined,Manager\n";
const row = (n: string, mgr = "") =>
  `${n},Imported ${n},Clerk,IN,expat-full-time,2024-01-01,${mgr}\n`;
const SALARY = "Emp No,Code,Label,Amount,Bucket\n";

describe("import rollback", () => {
  let ctx: Ctx;
  let s: Seeded;
  beforeAll(async () => {
    ({ ctx, s } = await importWorld("imrb"));
  });
  const rollback = (id: string, token = s.owner.token) => imp(ctx, token,
    s.companyId, "POST", `/${id}/rollback`, { reason: "Wrong file" });
  const numbers = async (prefix: string) => (await sql(ctx, s.companyId,
    "SELECT number FROM employees WHERE number LIKE $1 ORDER BY number",
    [`${prefix}%`])).map((r) => r.number);
  const version = async (id: string) => Number((await sql(ctx,
    s.companyId, "SELECT salary_version AS v FROM employees WHERE id = $1",
    [id]))[0]!.v);

  it("rollback_removes_created and keeps the chain valid", async () => {
    const id = await committed(ctx, s.hr.token, s.companyId, "employees",
      HEAD + row("R-1") + row("R-2") + row("R-3"));
    const r = await rollback(id);
    expect(r.status, r.text).toBe(200);
    expect(r.body.status).toBe("rolled-back");
    expect(await numbers("R-")).toEqual([]);
    const v = await call(ctx.app, s.owner.token, s.companyId, "GET",
      "/v1/audit-events/verify");
    expect(v.body.ok).toBe(true);
    expect((await rollback(id)).body.error.code)
      .toBe("IMPORT_NOT_COMMITTED");
  });

  it("commit_manager_later_in_file", async () => {
    const id = await committed(ctx, s.hr.token, s.companyId, "employees",
      HEAD + row("M-1", "M-3") + row("M-2") + row("M-3"));
    const [a] = await sql(ctx, s.companyId, `SELECT e.manager_id,
      (SELECT id FROM employees WHERE number = 'M-3') AS boss
      FROM employees e WHERE e.number = 'M-1'`);
    expect(a!.manager_id).toBe(a!.boss);
    expect((await rollback(id)).status).toBe(200);
    expect(await numbers("M-")).toEqual([]);
  });

  it("rollback_restores_salary", async () => {
    const id = s.emp.report2;
    const v0 = await version(id);
    const batch = await committed(ctx, s.hr.token, s.companyId, "salaries",
      `${SALARY}E-3,basic,Basic,5000.00,fixed\n`);
    expect((await rollback(batch)).status).toBe(200);
    const e = await call(ctx.app, s.owner.token, s.companyId, "GET",
      `/v1/employees/${id}`);
    expect(e.text).toContain(SENTINELS.report2.salary);
    expect(await version(id)).toBe(v0 + 2);
  });

  it("rollback_reverses_leave", async () => {
    const lt = await call(ctx.app, s.hr.token, s.companyId, "POST",
      "/v1/leave-types", { name: "Annual", paid: true, annualDays: 20 });
    const batch = await committed(ctx, s.hr.token, s.companyId,
      "leave-balances", "Emp No,Leave Type,Year,Remaining\n" +
      "E-2,Annual,2026,25\n");
    expect((await rollback(batch)).status).toBe(200);
    const b = await withTenant(ctx.deps.db, { companyId: s.companyId,
      userId: null }, (tx) => balanceFor(tx, s.companyId, s.emp.report,
      lt.body.id, 2026));
    expect(b.remainingDays).toBe(20);
  });

  it("rollback_blocked_in_use", async () => {
    const batch = await committed(ctx, s.hr.token, s.companyId,
      "employees", HEAD + row("U-1"));
    const [e] = await sql(ctx, s.companyId,
      "SELECT id FROM employees WHERE number = 'U-1'");
    const t = (await call(ctx.app, s.hr.token, s.companyId, "POST",
      "/v1/leave-types", { name: "Sick", paid: true, annualDays: 10 }))
      .body;
    await sql(ctx, s.companyId, `INSERT INTO leave_requests (id,
      company_id, employee_id, leave_type_id, start_date, end_date,
      half_units, status, created_by, created_at) VALUES (gen_random_uuid(),
      $1, $2, $3, '2026-05-04', '2026-05-04', 2, 'pending', $4, now())`,
    [s.companyId, e!.id, t!.id, s.hr.userId]);
    const r = await rollback(batch);
    expect(r.status).toBe(409);
    expect(r.body.error.detail.blockers).toEqual(["EMPLOYEE_IN_USE"]);
    const rep = await imp(ctx, s.hr.token, s.companyId, "GET",
      `/${batch}/report`);
    expect(rep.body.rollback.blockers).toEqual([{ code: "EMPLOYEE_IN_USE",
      entityId: e!.id, tables: ["leave_requests"] }]);
    expect(await numbers("U-")).toEqual(["U-1"]);
  });

  it("rollback_blocked_changed", async () => {
    const batch = await committed(ctx, s.hr.token, s.companyId,
      "employees", HEAD + row("X-1") + row("X-2"));
    const [e] = await sql(ctx, s.companyId,
      "SELECT id FROM employees WHERE number = 'X-1'");
    await call(ctx.app, s.hr.token, s.companyId, "PATCH",
      `/v1/employees/${e!.id}`, { jobTitle: "Edited" });
    const r = await rollback(batch);
    expect(r.body.error.detail.blockers).toEqual(["CHANGED_SINCE_IMPORT"]);
    const b2 = await committed(ctx, s.hr.token, s.companyId, "employees",
      HEAD + row("Y-1"));
    await committed(ctx, s.hr.token, s.companyId, "salaries",
      `${SALARY}Y-1,basic,Basic,3000.00,fixed\n`);
    expect((await rollback(b2)).body.error.detail.blockers)
      .toEqual(["CHANGED_SINCE_IMPORT"]);
  });

  it("rollback_roles", async () => {
    const batch = await committed(ctx, s.hr.token, s.companyId,
      "employees", HEAD + row("Z-1"));
    const hr = await rollback(batch, s.hr.token);
    expect(hr.body.error.code).toBe("FORBIDDEN");
    const plain = await login(ctx.app, s.owner.email, PASSWORD);
    const noMfa = await rollback(batch, plain.body.token);
    expect(noMfa.body.error.code).toBe("MFA_REQUIRED");
  });

  it("report_has_no_values", async () => {
    const batch = await committed(ctx, s.hr.token, s.companyId, "salaries",
      `${SALARY}E-4,basic,Basic,4321.00,fixed\n`);
    const r = await imp(ctx, s.hr.token, s.companyId, "GET",
      `/${batch}/report`);
    expect(r.body.rows).toEqual([{ row: 2, action: "update",
      entityType: "salary", entityId: s.emp.outsider }]);
    for (const x of ["4321.00", SENTINELS.outsider.salary,
      SENTINELS.outsider.iban]) expect(r.text).not.toContain(x);
  });

  it("no_direct_delete", async () => {
    await expect(sql(ctx, s.companyId, "DELETE FROM employees"))
      .rejects.toThrow(/permission denied/);
    const batch = await committed(ctx, s.hr.token, s.companyId,
      "employees", HEAD + row("Q-1"));
    const other = await signup(ctx.app, "imrbo");
    await expect(sql(ctx, other.companyId,
      "SELECT import_undo_created($1)", [batch])).rejects.toThrow(
      /IMPORT_UNDO/);
    expect(await numbers("Q-")).toEqual(["Q-1"]);
  });

  it("rollback_blocked_after_pay_run", async () => {
    // A fresh company: the other tests' imported staff have no pay.
    ({ ctx, s } = await importWorld("imrbp"));
    const batch = await committed(ctx, s.hr.token, s.companyId, "salaries",
      `${SALARY}E-1,basic,Basic,1200.00,fixed\n`);
    ctx.clock.advance(1000);
    const run = await postRun(ctx, s.hr, s, "rb-1", march);
    expect(run.status, run.text).toBe(201);
    const r = await rollback(batch);
    expect(r.status).toBe(409);
    expect(r.body.error.detail.blockers).toEqual(["PAY_RUN_AFTER_IMPORT"]);
    const e = await call(ctx.app, s.owner.token, s.companyId, "GET",
      `/v1/employees/${s.emp.manager}`);
    expect(e.text).toContain("1200.00");
  });
});
