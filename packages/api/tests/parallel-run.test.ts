import { describe, expect, it } from "vitest";
import {
  MATCH_RATE_STATEMENT,
  ParallelRun,
} from "@payroll/contract";
import {
  calculatePayslip,
  DEFAULT_PAYROLL_PACKS,
  EngineError,
  parseAed,
} from "@payroll/engine";
import { buildParallelInput } from "../src/parallel/input";
import { importWorld, mapped, sql, type Ctx } from "./helpers/import-world";
import { salaryOf, type Seeded } from "./helpers/seed";
import { call } from "./helpers/test-app";

const HEAD = "Emp No,Gross,Net\n";
const MARCH = { year: 2026, month: 3 };

async function run(ctx: Ctx, s: Seeded, csv: string, token = s.hr.token,
  extra: Record<string, number> = {}) {
  const b = await mapped(ctx, s.hr.token, s.companyId, "payroll-results",
    csv, extra);
  return call(ctx.app, token, s.companyId, "POST", "/v1/parallel-runs",
    { importId: b.id, period: MARCH, normalHoursPerDay: 8 });
}

async function hire(ctx: Ctx, s: Seeded, number: string,
  workerClass: string, nationality: string) {
  const e = await call(ctx.app, s.hr.token, s.companyId, "POST",
    "/v1/employees", { number, fullName: `P ${number}`, jobTitle: "Clerk",
      nationality, workerClass, joiningDate: "2020-01-01" });
  await call(ctx.app, s.hr.token, s.companyId, "PUT",
    `/v1/employees/${e.body.id}/salary`, salaryOf("3000.00"));
}

function gccCode(): string {
  const n = { id: "x", companyId: "c", number: "G", fullName: "G",
    fullNameAr: null, email: null, departmentId: null, managerId: null,
    jobTitle: "C", nationality: "SA", workerClass: "gcc-national" as const,
    joiningDate: "2020-01-01", lastWorkingDate: null, labourPersonId: null,
    emiratesIdNumber: null, salary: [{ code: "basic", label: "B",
      labelAr: null, amount: parseAed("3000.00"), sifBucket: "fixed" as const
    }], salaryVersion: 1, bank: null, bankVersion: 0, unreadable: [] };
  const b = buildParallelInput(n, MARCH, 8, []);
  try {
    if (b.ok) calculatePayslip(b.input, DEFAULT_PAYROLL_PACKS);
  } catch (e) {
    if (e instanceof EngineError) return e.code;
  }
  throw new Error("engine did not refuse");
}

describe("parallel runs", () => {
  it("create_parallel_run, roles, audit, report, no pay run", async () => {
    const { ctx, s } = await importWorld("parun");
    const before = await sql(ctx, s.companyId, `SELECT
      (SELECT count(*) FROM pay_runs) AS runs,
      (SELECT count(*) FROM payslips) AS slips`);
    const csv = `${HEAD}E-1,2611.11,2611.11\nE-2,3722.22,3722.22\n`;
    const r = await run(ctx, s, csv);
    expect(r.status, r.text).toBe(201);
    expect(ParallelRun.safeParse(r.body).success).toBe(true);
    expect(r.body.statement).toBe(MATCH_RATE_STATEMENT);
    expect(r.body.measured).toMatchObject({ rowsInFile: 2, compared: 2,
      matched: 2 });
    // missing_from_file_listed: E-3 and E-4 are active but absent.
    const missing = r.body.employees.filter((e: { notCompared: unknown }) =>
      e.notCompared !== null).map((e: { employeeNumber: string;
      notCompared: { reason: string } }) =>
      [e.employeeNumber, e.notCompared.reason]);
    expect(missing).toEqual([["E-3", "MISSING_FROM_FILE"],
      ["E-4", "MISSING_FROM_FILE"]]);
    expect(await sql(ctx, s.companyId, `SELECT
      (SELECT count(*) FROM pay_runs) AS runs,
      (SELECT count(*) FROM payslips) AS slips`)).toEqual(before);
    const m = await run(ctx, s, csv, s.manager.token);
    expect(m.status).toBe(403);
    const audit = await sql(ctx, s.companyId, `SELECT data FROM
      audit_events WHERE action = 'parallel-run.created'`);
    expect(JSON.stringify(audit)).not.toMatch(/\d+\.\d{2}/);
    const rep = await call(ctx.app, s.hr.token, s.companyId, "GET",
      `/v1/parallel-runs/${r.body.id}/report`);
    const lines = rep.text.split("\r\n");
    expect(lines[0]).toBe("employee,line,theirs,ours,diff,cause," +
      "certainty,explanation");
    for (const l of lines) {
      for (const cell of l.split(",")) expect(cell).not.toMatch(/^=/);
    }
    const list = await call(ctx.app, s.owner.token, s.companyId, "GET",
      "/v1/parallel-runs");
    expect(list.body.items[0].employees).toBeUndefined();
  });

  it("not_compared_never_matched", async () => {
    const { ctx, s } = await importWorld("parnc");
    await hire(ctx, s, "N-1", "uae-national", "AE");
    await hire(ctx, s, "G-1", "gcc-national", "SA");
    const r = await run(ctx, s, `${HEAD}N-1,4500.00,4500.00\n` +
      "G-1,4500.00,4500.00\nZZ999,1.00,1.00\n");
    const reasons = r.body.employees.slice(0, 3).map((e: {
      notCompared: { reason: string; engineCode: string | null } }) =>
      e.notCompared);
    expect(reasons).toEqual([
      { reason: "NATIONAL_GPSSA_NOT_STORED", engineCode: null },
      { reason: "ENGINE_REFUSED", engineCode: gccCode() },
      { reason: "EMPLOYEE_NOT_FOUND", engineCode: null }]);
    expect(r.body.measured.matched).toBe(0);
    expect(r.body.measured.compared).toBe(0);
  });

  it("wrong_kind_and_mapping", async () => {
    const { ctx, s } = await importWorld("parwk");
    const emp = await mapped(ctx, s.hr.token, s.companyId, "employees",
      "Emp No,Name\nX-1,X\n");
    const k = await call(ctx.app, s.hr.token, s.companyId, "POST",
      "/v1/parallel-runs", { importId: emp.id, period: MARCH,
        normalHoursPerDay: 8 });
    expect(k.body.error.code).toBe("IMPORT_KIND_MISMATCH");
    const b = await mapped(ctx, s.hr.token, s.companyId, "payroll-results",
      `${HEAD}E-1,1.00,1.00\n`);
    const { net: _, ...m } = b.mapping;
    await call(ctx.app, s.hr.token, s.companyId, "PUT",
      `/v1/imports/${b.id}/mapping`, { mapping: m });
    const r = await call(ctx.app, s.hr.token, s.companyId, "POST",
      "/v1/parallel-runs", { importId: b.id, period: MARCH,
        normalHoursPerDay: 8 });
    expect(r.status).toBe(422);
    expect(r.body.error).toMatchObject({ code: "IMPORT_MAPPING_INCOMPLETE",
      detail: { missing: ["net"] } });
  });
});
