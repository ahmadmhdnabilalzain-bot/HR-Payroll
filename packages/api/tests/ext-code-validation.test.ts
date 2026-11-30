import { randomUUID } from "node:crypto";
import { FINANCE_DEFAULTS, FinanceSettings } from "@payroll/contract";
import { beforeAll, describe, expect, it } from "vitest";
import { withTenant } from "../src/db/tenant";
import { toErrorResponse } from "../src/http/errors";
import { applyFinanceSettings } from "../src/ledger/module";
import { seedCompany, type Seeded } from "./helpers/seed";
import { makeApp } from "./helpers/test-app";

const settings = (ext: string): FinanceSettings => ({
  ...FINANCE_DEFAULTS.bank, chartTemplate: null,
  entities: [{ code: "MAIN", name: "Main entity", nameAr: null,
    mode: "sub-ledger", fiscalYearStart: 1, vatTaxYearEnd: null,
    lockPolicy: "strict", glExportTarget: null, apportionmentMethod: null,
    extMap: { "4010": { "client-gl": ext } } }] });

/** No HTTP route carries an ext code yet; the settings hook is the
 * one door, so these go through it as the future route will. */
describe("ext code validation answers 400, never 500", () => {
  let ctx: Awaited<ReturnType<typeof makeApp>>;
  let s: Seeded;
  const apply = (v: FinanceSettings) => withTenant(ctx.deps.db,
    { companyId: s.companyId, userId: s.owner.userId }, (tx) =>
      applyFinanceSettings(tx, { companyId: s.companyId,
        userId: s.owner.userId, at: "2026-03-01T08:00:00.000Z",
        newId: () => randomUUID() }, v));

  beforeAll(async () => {
    ctx = await makeApp();
    s = await seedCompany(ctx, "extcode");
  });

  it("the contract refuses a formula code as 400", () => {
    const r = FinanceSettings.safeParse(settings("=cmd"));
    expect(r.success).toBe(false);
    const out = toErrorResponse(r.error, "req-1");
    expect(out.status).toBe(400);
    expect(out.body.error.code).toBe("VALIDATION_FAILED");
  });

  it("setExtCode refuses a bad code before the SQL, as 400", async () => {
    const err = await apply(settings("＝x")).catch((e: unknown) => e);
    const out = toErrorResponse(err, "req-2");
    expect(out.status).toBe(400);
    expect(out.body.error.code).toBe("VALIDATION_FAILED");
  });

  it("a good code still applies and is stored", async () => {
    await apply({ ...settings(""), entities: [{
      ...settings("").entities[0]!, extMap: {} }] });
    const AT = "2026-03-01T08:00:00.000Z";
    await withTenant(ctx.deps.db, { companyId: s.companyId,
      userId: s.owner.userId }, async (tx) => {
      await tx.query(
        `INSERT INTO ledger_accounts (company_id, entity_id, code, name,
           name_ar, type, normal_side, class, modes, ct_tag,
           default_tax_code, created_by, created_at, updated_at)
         SELECT $1, id, '4010', 'Fees', 'x', 'expense', 'debit',
           'normal', '{sub-ledger,books}', 'deductible', 'UND', $2, $3, $3
         FROM ledger_entities WHERE company_id = $1`,
        [s.companyId, s.owner.userId, AT]);
    });
    await apply(settings("ACC-12"));
    const rows = await ctx.deps.db.query<{ ext_code: string }>(
      "SELECT ext_code FROM ledger_ext_map WHERE company_id = $1",
      [s.companyId]);
    expect(rows.map((r) => r.ext_code)).toEqual(["ACC-12"]);
  });
});
