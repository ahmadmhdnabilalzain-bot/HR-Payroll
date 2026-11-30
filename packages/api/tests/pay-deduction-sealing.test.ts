import { beforeAll, describe, expect, it } from "vitest";
import { withTenant } from "../src/db/tenant";
import { sealLegacy } from "../src/payroll/deduction-seal";
import {
  addOwner,
  postRun,
  seedCompany,
  type Seeded,
  type SeedUser,
} from "./helpers/seed";
import { call, makeApp } from "./helpers/test-app";

/**
 * Deduction and loan amounts are stored sealed (LEDGER 24av): the
 * database column holds no clear amount, an older row is sealed the
 * next time a run reads it, the API still shows the amounts, and the
 * balance of a loan rolls run by run.
 */
const LOAN = (employeeId: string, ref: string) => ({ employeeId,
  kind: "loan", ref, amount: "2000.00", instalment: "600.00",
  consentOnFile: true });

describe("deduction amounts sealed at rest", () => {
  let ctx: Awaited<ReturnType<typeof makeApp>>;
  let s: Seeded;
  let owner2: SeedUser;
  let runId = "";
  const as = (u: SeedUser, method: string, path: string, body?: unknown) =>
    call(ctx.app, u.token, s.companyId, method, path, body);
  const rows = () => withTenant(ctx.deps.db, { companyId: s.companyId,
    userId: null }, (tx) => tx.query<Record<string, unknown>>(
    `SELECT ref, amount_fils, instalment_fils, amount_enc, instalment_enc
     FROM pay_deductions ORDER BY ref`));
  beforeAll(async () => {
    ctx = await makeApp({ start: "2026-03-31T15:00:00.000Z" });
    s = await seedCompany(ctx, "seal");
    owner2 = await addOwner(ctx, s);
  }, 120_000);

  it("a new deduction holds no clear amount in the database", async () => {
    const made = await as(s.hr, "POST", "/v1/pay-deductions",
      LOAN(s.emp.report, "LN-1"));
    expect(made.status, made.text).toBe(201);
    expect(made.body).toMatchObject({ remaining: "2000.00",
      instalment: "600.00" });
    const [r] = await rows();
    expect(r!.amount_fils).toBeNull();
    expect(r!.instalment_fils).toBeNull();
    const dump = JSON.stringify(r);
    expect(dump).toMatch(/v1\./);
    expect(dump).not.toContain("200000");
    expect(dump).not.toContain("60000");
    expect(dump).not.toContain("2000.00");
    const list = await as(s.hr, "GET", "/v1/pay-deductions");
    expect(list.body.items[0]).toMatchObject({ amount: "2000.00" });
  });

  it("a sealed amount cannot be changed or put back in clear",
    async () => {
      const bad = (sql: string) => withTenant(ctx.deps.db,
        { companyId: s.companyId, userId: null },
        (tx) => tx.query(sql)).then(() => "ok", () => "refused");
      expect(await bad("UPDATE pay_deductions SET amount_fils = 5"))
        .toBe("refused");
      expect(await bad("UPDATE pay_deductions SET amount_enc = 'v1.x.y'"))
        .toBe("refused");
    });

  it("an older clear row is sealed when a run reads it, and still " +
    "computes", async () => {
    const e = s.emp.report2;
    await withTenant(ctx.deps.db, { companyId: s.companyId, userId: null },
      (tx) => tx.query(
        `INSERT INTO pay_deductions (id, company_id, employee_id, kind,
           ref, amount_fils, instalment_fils, consent_on_file, status,
           created_by, created_at) VALUES ($1, $2, $3, 'loan', 'OLD-1',
           300000, 50000, true, 'open', $3, '2026-03-01T00:00:00Z')`,
        [ctx.deps.newId(), s.companyId, e]));
    expect((await rows()).find((r) => r.ref === "OLD-1")!.amount_fils)
      .toBe(300000n);
    const run = await postRun(ctx, s.hr, s, "seal-1", { period:
      { year: 2026, month: 3 }, entries: [] });
    expect(run.status, run.text).toBe(201);
    runId = run.body.id;
    const old = (await rows()).find((r) => r.ref === "OLD-1")!;
    expect(old.amount_fils).toBeNull();
    expect(old.instalment_fils).toBeNull();
    expect(old.amount_enc).toMatch(/^v1\./);
    const slips = (await as(s.hr, "GET",
      `/v1/pay-runs/${run.body.id}/payslips`)).body.items as any[];
    expect(slips.find((p) => p.employeeId === e).deductions[0])
      .toMatchObject({ ref: "OLD-1", amount: "500.00" });
    // Sealing again moves nothing.
    expect(await withTenant(ctx.deps.db, { companyId: s.companyId,
      userId: null }, (tx) => sealLegacy(tx, ctx.deps, s.companyId)))
      .toBe(0);
  });

  it("the loan balance rolls run by run and a paid-off loan settles",
    async () => {
      const ok = await as(owner2, "POST", `/v1/pay-runs/${runId}/approve`);
      expect(ok.status, ok.text).toBe(200);
      const b = (await as(s.hr, "GET", "/v1/pay-loan-balances")).body
        .items as any[];
      const ln = b.find((x) => x.ref === "LN-1");
      expect(ln).toMatchObject({ status: "open", principal: "2000.00",
        taken: "600.00", balance: "1400.00" });
      expect(ln.history).toEqual([expect.objectContaining({
        month: 3, taken: "600.00", balanceAfter: "1400.00" })]);
      const old = b.find((x) => x.ref === "OLD-1");
      expect(old).toMatchObject({ taken: "500.00", balance: "2500.00" });
      const mine = await as(s.hr, "GET",
        `/v1/pay-loan-balances?employeeId=${s.emp.report}`);
      expect(mine.body.items).toHaveLength(1);
      expect((await as(s.employee, "GET", "/v1/pay-loan-balances")).status)
        .toBe(403);
    });
});

describe("the leaver setting", () => {
  it("is off until the owner turns it on, audited, owner only", async () => {
    const ctx = await makeApp({ start: "2026-03-31T15:00:00.000Z" });
    const s = await seedCompany(ctx, "lvset");
    const as = (u: SeedUser, m: string, p: string, b?: unknown) =>
      call(ctx.app, u.token, s.companyId, m, p, b);
    expect((await as(s.hr, "GET", "/v1/pay-leaver-settings")).body)
      .toMatchObject({ settlementInFile: false, version: 0 });
    expect((await as(s.hr, "PUT", "/v1/pay-leaver-settings",
      { settlementInFile: true })).status).toBe(403);
    const on = await as(s.owner, "PUT", "/v1/pay-leaver-settings",
      { settlementInFile: true });
    expect(on.status, on.text).toBe(200);
    expect(on.body).toMatchObject({ settlementInFile: true, version: 1 });
    expect((await as(s.owner, "PUT", "/v1/pay-leaver-settings",
      { settlementInFile: true, extra: 1 })).status).toBe(400);
    const a = await as(s.hr, "GET", "/v1/audit-events?limit=50");
    expect(JSON.stringify(a.body)).toContain("pay-leaver-settings.updated");
    // A run made now freezes the setting; no leaver: nothing listed.
    const run = await postRun(ctx, s.hr, s, "lv-1", { period:
      { year: 2026, month: 3 }, entries: [] });
    expect(run.status, run.text).toBe(201);
    const lv = await as(s.hr, "GET",
      `/v1/pay-runs/${run.body.id}/leaver-settlements`);
    expect(lv.body).toMatchObject({ settlementInFile: true, items: [],
      fileTotal: "0.00" });
  });
});
