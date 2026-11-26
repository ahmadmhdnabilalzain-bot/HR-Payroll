import { beforeAll, describe, expect, it } from "vitest";
import { withTenant } from "../src/db/tenant";
import { imp, importWorld, mapped, upload, type Ctx } from
  "./helpers/import-world";
import type { Seeded } from "./helpers/seed";

const HEAD = "Emp No,Name,Job,Nationality,Class,Joined\n";
const row = (n: string, joined = "2024-01-01", name = `P ${n}`) =>
  `${n},${name},Clerk,IN,expat-full-time,${joined}\n`;

async function count(ctx: Ctx, s: Seeded, sql: string): Promise<number> {
  const [r] = await withTenant(ctx.deps.db, { companyId: s.companyId,
    userId: null }, (tx) => tx.query<{ n: number }>(sql));
  return Number(r!.n);
}

describe("import dry run", () => {
  let ctx: Ctx;
  let s: Seeded;
  beforeAll(async () => {
    ({ ctx, s } = await importWorld("imdry"));
  });
  const validate = (id: string) => imp(ctx, s.hr.token, s.companyId,
    "POST", `/${id}/validate`);

  it("dry_run_writes_nothing", async () => {
    const b = await mapped(ctx, s.hr.token, s.companyId, "employees",
      HEAD + row("N-1") + row("N-2"));
    const emps = "SELECT count(*) AS n FROM employees";
    const audits = `SELECT count(*) AS n FROM audit_events
      WHERE action <> 'import.validated'`;
    const [e0, a0] = [await count(ctx, s, emps), await count(ctx, s, audits)];
    const r = await validate(b.id);
    expect(r.status, r.text).toBe(200);
    expect(await count(ctx, s, emps)).toBe(e0);
    expect(await count(ctx, s, audits)).toBe(a0);
  });

  it("dry_run_status", async () => {
    const bad = await mapped(ctx, s.hr.token, s.companyId, "employees",
      HEAD + row("N-3", "31/02/2026"));
    const r = await validate(bad.id);
    expect(r.body).toMatchObject({ status: "mapped", planHash: null });
    expect(r.body.counts.error).toBe(1);
    const ok = await mapped(ctx, s.hr.token, s.companyId, "employees",
      HEAD + row("N-4"));
    const v = await validate(ok.id);
    expect(v.body.status).toBe("validated");
    expect(v.body.planHash).toMatch(/^[0-9a-f]{64}$/);
    expect(v.body.rows).toEqual([{ row: 2, action: "create",
      entityKey: "N-4" }]);
  });

  it("dry_run_truncates", async () => {
    let csv = HEAD;
    for (let i = 0; i < 1200; i++) csv += row(`T-${i}`, "31/02/2026");
    const b = await mapped(ctx, s.hr.token, s.companyId, "employees", csv);
    const r = await validate(b.id);
    expect(r.body.findings.length).toBe(1000);
    expect(r.body.findingsTruncated).toBe(200);
  });

  it("findings_csv_guarded", async () => {
    const b = await mapped(ctx, s.hr.token, s.companyId, "employees",
      HEAD + row("N-5", "=1+1", "=1+1"));
    await validate(b.id);
    const r = await imp(ctx, s.hr.token, s.companyId, "GET",
      `/${b.id}/findings`);
    expect(r.status).toBe(200);
    const lines = r.text.split("\r\n");
    expect(lines[0]).toBe("row,column,field,code,severity,message");
    expect(r.text).toContain("INVALID_DATE");
    // No field of any line starts as a formula.
    for (const l of lines) {
      for (const cell of l.split(",")) expect(cell).not.toMatch(/^[=+@]/);
    }
  });

  it("validate_needs_mapping", async () => {
    const u = await upload(ctx, s.hr.token, s.companyId, "employees",
      HEAD + row("N-6"));
    const r = await validate(u.body.id);
    expect(r.status).toBe(409);
    expect(r.body.error.code).toBe("IMPORT_NOT_MAPPED");
  });
});
