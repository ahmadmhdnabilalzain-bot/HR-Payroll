import { LIABILITY_NOTE } from "@payroll/contract";
import {
  calculateSettlement,
  fils,
  GRATUITY_PACKS,
} from "@payroll/engine";
import { beforeAll, describe, expect, it } from "vitest";
import { toMoney } from "../src/db/money";
import { toCsv } from "../src/http/csv";
import { seedCompany, type Seeded, type SeedUser } from "./helpers/seed";
import { ackAndApprove, seedTwoMonths } from "./helpers/seed-owner";
import { pdfText } from "./helpers/pdf-text";
import {
  call,
  callBytes,
  login,
  makeApp,
  PASSWORD,
} from "./helpers/test-app";

describe("payroll reports and exports", () => {
  let ctx: Awaited<ReturnType<typeof makeApp>>;
  let s: Seeded;
  const as = (u: SeedUser, method: string, path: string, body?: unknown) =>
    call(ctx.app, u.token, s.companyId, method, path, body);
  const fixed = { periodMode: "fixed", fromPeriod: { year: 2026,
    month: 2 }, toPeriod: { year: 2026, month: 3 } };
  const run = (u: SeedUser, spec: unknown) => as(u, "POST",
    "/v1/reports/run", spec);

  beforeAll(async () => {
    ctx = await makeApp({ start: "2026-04-01T08:00:00.000Z" });
    s = await seedCompany(ctx, "rep");
    const { marRunId } = await seedTwoMonths(ctx, s);
    await ackAndApprove(ctx.app, s.owner, s.companyId, marRunId);
  });

  it("run_register_columns_subset", async () => {
    const r = await run(s.hr, { dataset: "payroll-register",
      columns: ["employeeNumber", "gross"], filters: fixed,
      sort: { column: "employeeNumber", dir: "asc" } });
    expect(r.status, r.text).toBe(200);
    expect(r.body.columns.map((c: any) => c.id)).toEqual(
      ["employeeNumber", "gross"]);
    expect(r.body.rows.length).toBe(8);
    expect(r.body.rows.every((x: string[]) => x.length === 2)).toBe(true);
  });

  it("unknown_column_422 and range_over_24_months_422", async () => {
    const a = await run(s.hr, { dataset: "headcount", columns: ["nope"],
      filters: fixed });
    expect([a.status, a.body.error.code]).toEqual([422,
      "REPORT_COLUMN_UNKNOWN"]);
    const b = await run(s.hr, { dataset: "headcount", columns: ["active"],
      filters: { periodMode: "fixed", fromPeriod: { year: 2024, month: 1 },
        toPeriod: { year: 2026, month: 3 } } });
    expect([b.status, b.body.error.code]).toEqual([422,
      "REPORT_RANGE_TOO_LONG"]);
  });

  it("variance and cost by department", async () => {
    const v = await run(s.hr, { dataset: "payroll-variance",
      columns: ["employeeNumber", "difference", "causes"],
      filters: { periodMode: "last-closed-month" } });
    const a = v.body.rows.find((x: string[]) => x[0] === "E-2");
    expect(a).toEqual(["E-2", "200.00", "SALARY_CHANGED"]);
    const c = await run(s.hr, { dataset: "payroll-cost-by-department",
      columns: ["period", "headcount", "employerContributions"],
      filters: fixed });
    expect(c.body.rows).toContainEqual(["2026-03", "4", "not computed"]);
  });

  it("liability_matches_engine", async () => {
    const r = await run(s.hr, { dataset: "gratuity-liability",
      columns: ["employeeNumber", "gratuity", "status"],
      filters: { periodMode: "last-closed-month", asOf: "2026-03-31" } });
    const want = calculateSettlement({ gratuity: { joiningDate:
      "2019-01-01", lastWorkingDate: "2026-03-31", unpaidLeaveDays: 0,
    lastBasicMonthly: fils(111111n), workerClass: "expat-full-time" },
    unusedLeaveDays: 0 }, GRATUITY_PACKS).value.gratuity;
    expect(r.body.rows).toContainEqual(["E-1", toMoney(want), "computed"]);
    expect(r.body.notes).toContain(LIABILITY_NOTE);
  });

  it("export_csv_and_download; export_pdf_text", async () => {
    const spec = { dataset: "payroll-register",
      columns: ["employeeNumber", "employeeName", "gross"], filters: fixed };
    const d = await as(s.hr, "POST", "/v1/report-definitions",
      { name: "Register", spec });
    expect(d.status, d.text).toBe(201);
    const plain = await login(ctx.app, s.hr.email, PASSWORD);
    const no = await call(ctx.app, plain.body.token, s.companyId, "POST",
      `/v1/report-definitions/${d.body.id}/exports`, { format: "csv" });
    expect(no.body.error.code).toBe("MFA_REQUIRED");
    const e = await as(s.hr, "POST",
      `/v1/report-definitions/${d.body.id}/exports`, { format: "csv" });
    expect(e.status, e.text).toBe(201);
    const file = await callBytes(ctx.app, s.hr.token, s.companyId,
      `/v1/report-exports/${e.body.id}/download`);
    expect(file.headers.get("content-type")).toMatch(/^text\/csv/);
    const rows = (await run(s.hr, spec)).body;
    expect(new TextDecoder("utf-8", { ignoreBOM: true })
      .decode(file.bytes)).toBe(toCsv(null,
      rows.columns.map((c: any) => c.label), rows.rows));
    const p = await as(s.hr, "POST",
      `/v1/report-definitions/${d.body.id}/exports`, { format: "pdf" });
    const pdf = await callBytes(ctx.app, s.hr.token, s.companyId,
      `/v1/report-exports/${p.body.id}/download`);
    const text = (await pdfText(pdf.bytes)).text;
    for (const label of ["Employee number", "Employee name", "Gross"]) {
      expect(text).toContain(label);
    }
    const list = await as(s.owner, "GET", "/v1/report-exports");
    expect(list.body.items.length).toBe(2);
  });

  it("reports_manager_forbidden", async () => {
    for (const u of [s.manager, s.employee]) {
      expect((await run(u, { dataset: "headcount", columns: ["active"],
        filters: fixed })).status).toBe(403);
      expect((await as(u, "GET", "/v1/report-exports")).status).toBe(403);
    }
  });
});
