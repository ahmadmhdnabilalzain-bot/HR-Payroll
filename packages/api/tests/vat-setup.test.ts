import {
  TAX_NOT_ADVICE,
  TRN_FORMAT_NOTE,
  VAT_ROUTES,
} from "@payroll/contract";
import { beforeAll, describe, expect, it } from "vitest";
import { withTenant } from "../src/db/tenant";
import { vatAudit } from "../src/tax/audit";
import { seedCompany, type Seeded } from "./helpers/seed";
import { asUser, SEED_TRN, vatProfile } from "./helpers/seed-vat";
import { call, login, makeApp, PASSWORD } from "./helpers/test-app";

type Ctx = Awaited<ReturnType<typeof makeApp>>;

describe("VAT setup: profile, categories, parameters", () => {
  let ctx: Ctx;
  let s: Seeded;
  beforeAll(async () => {
    ctx = await makeApp({ start: "2026-11-26T08:00:00.000Z" });
    s = await seedCompany(ctx, "vatset");
  });
  const hr = () => asUser(ctx, s, s.hr);
  const owner = () => asUser(ctx, s, s.owner);

  it("profile_defaults_version_0", async () => {
    const r = await hr()("GET", "/v1/tax-profile");
    expect(r.status, r.text).toBe(200);
    expect(r.body).toMatchObject({ version: 0, trn: null, tin: null,
      legalName: "vatset Trading LLC", taxGroupMember: false,
      holidays: [], expenseCategoryMap: [], trnNote: TRN_FORMAT_NOTE,
      note: TAX_NOT_ADVICE });
  });

  it("profile_owner_mfa_only", async () => {
    const body = { ...vatProfile(), expectedVersion: 0 };
    const h = await hr()("PUT", "/v1/tax-profile", body);
    expect(h.body.error.code).toBe("FORBIDDEN");
    const plain = await login(ctx.app, s.owner.email, PASSWORD);
    const noMfa = await call(ctx.app, plain.body.token, s.companyId, "PUT",
      "/v1/tax-profile", body);
    expect(noMfa.body.error.code).toBe("MFA_REQUIRED");
    const ok = await owner()("PUT", "/v1/tax-profile", body);
    expect(ok.status, ok.text).toBe(200);
    expect(ok.body).toMatchObject({ version: 1, trn: SEED_TRN,
      tin: "1000000000" });
    const again = await owner()("PUT", "/v1/tax-profile", body);
    expect(again.status).toBe(409);
    expect(again.body.error.code).toBe("TAX_PROFILE_VERSION_CONFLICT");
  });

  it("profile_audit_names_fields_only", async () => {
    const r = await owner()("GET", "/v1/audit-events?limit=50");
    const ev = r.body.items.find((e: { action: string }) =>
      e.action === "vat.profile.updated");
    expect(ev.data.changed).toContain("trn");
    expect(Object.keys(ev.data)).toEqual(["changed"]);
    expect(JSON.stringify(ev)).not.toContain(SEED_TRN);
    expect(JSON.stringify(ev)).not.toContain("Sample Trading");
    const bad = withTenant(ctx.deps.db, { companyId: s.companyId,
      userId: null }, (tx) => vatAudit(tx, { companyId: s.companyId,
      at: "2026-11-26T08:00:00.000Z", actorUserId: null,
      action: "vat.profile.updated", entityType: "tax-profile",
      entityId: null, data: { nested: { trn: "1" } } as never }));
    await expect(bad).rejects.toMatchObject(
      { code: "AUDIT_SENSITIVE_DATA" });
  });

  it("profile_mapping_must_name_purchase_categories", async () => {
    const sale = await hr()("POST", "/v1/tax-categories", { code: "map-s",
      name: "S", nameAr: null, treatment: "standard", direction: "sale" });
    const cat = await hr()("POST", "/v1/expense-categories",
      { code: "meals", name: "Meals", kind: "receipt" });
    const r = await owner()("PUT", "/v1/tax-profile", { ...vatProfile({
      expenseCategoryMap: [{ expenseCategoryId: cat.body.id,
        taxCategoryId: sale.body.id }] }), expectedVersion: 1 });
    expect(r.status).toBe(404);
    expect(r.body.error.code).toBe("TAX_CATEGORY_NOT_FOUND");
  });

  it("category_create_list_retire", async () => {
    const body = { code: "std-sales", name: "Standard sales",
      nameAr: null, treatment: "standard", direction: "sale" };
    const c = await hr()("POST", "/v1/tax-categories", body);
    expect(c.status, c.text).toBe(201);
    expect(c.body).toMatchObject({ status: "active", inUse: false });
    const dup = await hr()("POST", "/v1/tax-categories", body);
    expect(dup.body.error.code).toBe("TAX_CATEGORY_CODE_TAKEN");
    const ret = await hr()("PATCH", `/v1/tax-categories/${c.body.id}`,
      { status: "retired" });
    expect(ret.status, ret.text).toBe(200);
    const list = await hr()("GET", "/v1/tax-categories");
    expect(list.body.items.find((x: { id: string }) => x.id === c.body.id))
      .toMatchObject({ status: "retired", treatment: "standard" });
    const missing = await hr()("PATCH", "/v1/tax-categories/" +
      "00000000-0000-4000-8000-0000000000ff", { status: "active" });
    expect(missing.body.error.code).toBe("TAX_CATEGORY_NOT_FOUND");
  });

  it("parameters_route", async () => {
    const r = await hr()("GET", "/v1/vat/parameters");
    expect(r.status, r.text).toBe(200);
    expect(r.body.asOf).toBe("2026-11-26");
    const packs = new Set(r.body.params.map((p: { packId: string }) =>
      p.packId));
    expect(packs).toEqual(new Set(["ae-vat", "ae-vat-employee-expense",
      "ae-ct", "ae-einvoicing"]));
    const fine = r.body.params.find((p: { packId: string; key: string }) =>
      p.packId === "ae-vat" && p.key === "lateFilingFineFils");
    expect(fine).toMatchObject({ value: null, status: "unsourced",
      sourceUrl: null });
    // Source URLs carry percent-encoded bytes ("2015%20"); as the
    // wording scan does, they are not words.
    const words = r.text.replace(/https?:\/\/[^"]+/g, " ");
    expect(words).not.toMatch(/(?<![\d.])5\s*%/);
    expect(words).not.toMatch(/recoverable|compliant/i);
  });

  it("parameters_skip_packs_not_in_force", async () => {
    const early = await makeApp({ start: "2026-03-01T08:00:00.000Z" });
    const e = await seedCompany(early, "vatearly");
    const r = await asUser(early, e, e.hr)("GET", "/v1/vat/parameters");
    expect(r.status, r.text).toBe(200);
    const packs = new Set(r.body.params.map((p: { packId: string }) =>
      p.packId));
    expect(packs).toEqual(new Set(["ae-vat", "ae-ct"]));
  });

  it("vat_routes_payroll_roles_only", async () => {
    const gets = VAT_ROUTES.filter((r) => r.method === "GET" &&
      !r.path.includes("{"));
    for (const u of [s.manager, s.employee]) {
      for (const r of gets) {
        const res = await asUser(ctx, s, u)("GET", r.path);
        expect(res.status, `${r.id}`).toBe(403);
      }
    }
  });
});
