import { routeById } from "@payroll/contract";
import { beforeAll, describe, expect, it } from "vitest";
import { seedCompany, type Seeded } from "./helpers/seed";
import { asUser, SEED_TRN, seedVat, type VatSeed } from "./helpers/seed-vat";
import { makeApp } from "./helpers/test-app";
import { purchase, sale } from "./helpers/vat-docs";

type Ctx = Awaited<ReturnType<typeof makeApp>>;
const NOV = "2026-11-26T08:00:00.000Z";

describe("VAT ledger", () => {
  let ctx: Ctx;
  let s: Seeded;
  let v: VatSeed;
  const hr = () => asUser(ctx, s, s.hr);
  const post = (body: unknown) => hr()("POST", "/v1/vat/documents", body);
  beforeAll(async () => {
    ctx = await makeApp({ start: NOV });
    s = await seedCompany(ctx, "ledger");
  });

  it("no_profile_422", async () => {
    const cat = await hr()("POST", "/v1/tax-categories", { code: "x",
      name: "X", nameAr: null, treatment: "standard", direction: "sale" });
    const r = await post(sale(cat.body.id));
    expect(r.status).toBe(422);
    expect(r.body.error.code).toBe("TAX_PROFILE_INCOMPLETE");
    expect(r.body.error.detail.missing).toContain("trn");
    v = await seedVat(ctx, s);
  });

  it("create_sale_and_purchase", async () => {
    const r = await post(sale(v.categories.stdSales));
    expect(r.status, r.text).toBe(201);
    expect(r.body).toMatchObject({ findings: [], treatment: "standard",
      taxDate: "2026-08-10", source: "manual", status: "active",
      counterpartyTin: "1000000000", net: "1000.00", vat: "50.00" });
    const p = await post(purchase(v.categories.stdPurchases,
      { claimedVat: "5.00" }));
    expect(p.status, p.text).toBe(201);
    expect(p.body.claimedVat).toBe("5.00");
    const cats = await hr()("GET", "/v1/tax-categories");
    expect(cats.body.items.find((c: { id: string }) =>
      c.id === v.categories.stdSales).inUse).toBe(true);
  });

  it("rate_mismatch_is_warning", async () => {
    const r = await post(sale(v.categories.stdSales, { vat: "51.00",
      documentNumber: "S-2" }));
    expect(r.status, r.text).toBe(201);
    expect(r.body.findings.map((f: { code: string }) => f.code))
      .toEqual(["VAT_NOT_AT_STANDARD_RATE"]);
  });

  it("findings_for_trn_currency_and_simplified", async () => {
    const r = await post(purchase(v.categories.stdPurchases, {
      documentNumber: "P-9", counterpartyTrn: null,
      kind: "simplified-invoice", originalCurrency: "USD",
      exchangeRate: "3.6725" }));
    expect(r.status, r.text).toBe(201);
    expect(r.body.findings.map((f: { code: string }) => f.code).sort())
      .toEqual(["FOREIGN_CURRENCY", "SIMPLIFIED_INVOICE",
        "VAT_WITHOUT_TRN"]);
    const own = await post(purchase(v.categories.stdPurchases, {
      documentNumber: "P-10", counterpartyTrn: SEED_TRN }));
    expect(own.body.findings.map((f: { code: string }) => f.code))
      .toEqual(["COUNTERPARTY_TRN_IS_OWN"]);
  });

  it("a document before the first VAT period is warned (M12)", async () => {
    const r = await post(sale(v.categories.stdSales, {
      documentNumber: "S-old", issueDate: "2025-12-20" }));
    expect(r.status, r.text).toBe(201);
    expect(r.body.findings.map((f: { code: string }) => f.code))
      .toContain("BEFORE_FIRST_PERIOD");
  });

  it("zero_rated_with_vat_refused", async () => {
    const r = await post(sale(v.categories.zeroSales, {
      documentNumber: "Z-1" }));
    expect(r.status).toBe(422);
    expect(r.body.error.code).toBe("VAT_DOCUMENT_INVALID");
    expect(r.body.error.detail.problems).toContain("VAT_ON_NON_STANDARD");
  });

  it("direction_and_retired_category_refused", async () => {
    const r = await post(purchase(v.categories.stdSales, {
      documentNumber: "D-1" }));
    expect(r.body.error.detail.problems)
      .toContain("CATEGORY_DIRECTION_MISMATCH");
  });

  it("sale_needs_emirate", async () => {
    const r = await post(sale(v.categories.stdSales, { emirate: null,
      documentNumber: "S-3" }));
    expect(r.status).toBe(422);
    expect(r.body.error.detail.problems).toContain("EMIRATE_REQUIRED");
  });

  it("credit_note_needs_original", async () => {
    const r = await post(sale(v.categories.stdSales, {
      kind: "credit-note", documentNumber: "C-1" }));
    expect(r.status).toBe(400);
    expect(r.body.error.detail.fields).toContain(
      "body.originalDocumentNumber");
  });

  it("claimed_vat_on_sale_rejected", async () => {
    const r = await post(sale(v.categories.stdSales, { claimedVat: "1.00",
      documentNumber: "S-4" }));
    expect(r.status).toBe(400);
    expect(r.body.error.detail.fields).toContain("body.claimedVat");
  });

  it("claimed_vat_over_vat_rejected", async () => {
    const r = await post(purchase(v.categories.stdPurchases, {
      claimedVat: "5.01", documentNumber: "P-2" }));
    expect(r.status).toBe(400);
  });

  it("duplicate_sale_number_409", async () => {
    const r = await post(sale(v.categories.stdSales));
    expect(r.status).toBe(409);
    expect(r.body.error.code).toBe("VAT_DOCUMENT_DUPLICATE");
  });

  it("duplicate_purchase_same_supplier_409", async () => {
    const r = await post(purchase(v.categories.stdPurchases, {
      counterpartyName: "SUPPLIER llc" }));
    expect(r.body.error.code).toBe("VAT_DOCUMENT_DUPLICATE");
    const other = await post(purchase(v.categories.stdPurchases, {
      counterpartyName: "Other Supplier", counterpartyTrn: null }));
    expect(other.status, other.text).toBe(201);
  });

  it("one TRN and number is one purchase, whatever the name (I3)",
    async () => {
      const r = await post(purchase(v.categories.stdPurchases, {
        counterpartyName: "Supplier L.L.C." }));
      expect(r.body.error.code).toBe("VAT_DOCUMENT_DUPLICATE");
      const named = await post(purchase(v.categories.stdPurchases, {
        documentNumber: "P-N", counterpartyTrn: null,
        counterpartyName: "No TRN Shop" }));
      expect(named.status, named.text).toBe(201);
      const again = await post(purchase(v.categories.stdPurchases, {
        documentNumber: "P-N", counterpartyTrn: null,
        counterpartyName: "no trn shop" }));
      expect(again.body.error.code).toBe("VAT_DOCUMENT_DUPLICATE");
      const p = await post(purchase(v.categories.stdPurchases, {
        documentNumber: "P-T" }));
      const edit = await hr()("PATCH", `/v1/vat/documents/${p.body.id}`,
        { documentNumber: "P-1", counterpartyName: "Renamed LLC" });
      expect(edit.body.error.code).toBe("VAT_DOCUMENT_DUPLICATE");
    });

  it("update_rechecks_and_refuses_duplicates", async () => {
    const r = await post(sale(v.categories.stdSales, {
      documentNumber: "S-7" }));
    const dup = await hr()("PATCH", `/v1/vat/documents/${r.body.id}`,
      { documentNumber: "S-1" });
    expect(dup.body.error.code).toBe("VAT_DOCUMENT_DUPLICATE");
    const bad = await hr()("PATCH", `/v1/vat/documents/${r.body.id}`,
      { claimedVat: "1.00" });
    expect(bad.status).toBe(400);
    const ok = await hr()("PATCH", `/v1/vat/documents/${r.body.id}`,
      { net: "2000.00", vat: "100.00" });
    expect(ok.status, ok.text).toBe(200);
    expect(ok.body).toMatchObject({ net: "2000.00", findings: [] });
  });

  it("void_then_edit_409", async () => {
    const r = await post(sale(v.categories.stdSales, {
      documentNumber: "S-5" }));
    const path = `/v1/vat/documents/${r.body.id}`;
    const vd = await hr()("POST", `${path}/void`, { note: "typed twice" });
    expect(vd.status, vd.text).toBe(200);
    expect(vd.body).toMatchObject({ status: "voided",
      voidNote: "typed twice" });
    const edit = await hr()("PATCH", path, { net: "10.00" });
    expect(edit.body.error.code).toBe("VAT_DOCUMENT_VOIDED");
    const again = await hr()("POST", `${path}/void`, { note: "again" });
    expect(again.body.error.code).toBe("VAT_DOCUMENT_VOIDED");
    const reuse = await post(sale(v.categories.stdSales, {
      documentNumber: "S-5" }));
    expect(reuse.status, reuse.text).toBe(201);
  });

  it("void_needs_note", async () => {
    const r = await post(sale(v.categories.stdSales, {
      documentNumber: "S-6" }));
    const vd = await hr()("POST", `/v1/vat/documents/${r.body.id}/void`,
      { note: "" });
    expect(vd.status).toBe(400);
  });

  it("list_filters", async () => {
    const all = await hr()("GET", "/v1/vat/documents?direction=purchase");
    expect(all.status, all.text).toBe(200);
    expect(all.body.items.every((d: { direction: string }) =>
      d.direction === "purchase")).toBe(true);
    const und = await hr()("GET", "/v1/vat/documents?direction=purchase" +
      "&claimedVat=undecided");
    expect(und.body.items.every((d: { claimedVat: unknown }) =>
      d.claimedVat === null)).toBe(true);
    const voided = await hr()("GET", "/v1/vat/documents?status=voided");
    expect(voided.body.items.length).toBe(1);
  });

  it("audit_has_no_amounts", async () => {
    const r = await asUser(ctx, s, s.owner)("GET",
      "/v1/audit-events?limit=100");
    const vat = r.body.items.filter((e: { action: string }) =>
      e.action.startsWith("vat.document"));
    expect(vat.length).toBeGreaterThan(3);
    const text = JSON.stringify(vat);
    for (const x of ["1000.00", "100000000000011", "Buyer LLC", "50.00"]) {
      expect(text).not.toContain(x);
    }
  });

  it("ledger_roles", async () => {
    const ids = ["listVatDocuments", "createVatDocument", "getVatDocument",
      "updateVatDocument", "voidVatDocument", "importExpenseVat",
      "checkTrn"];
    const any = "00000000-0000-4000-8000-0000000000ff";
    for (const u of [s.manager, s.employee]) {
      for (const id of ids) {
        const d = routeById(id);
        const r = await asUser(ctx, s, u)(d.method,
          d.path.replace("{id}", any), d.method === "GET" ? undefined : {});
        expect(r.status, id).toBe(403);
      }
    }
  });

  it("check_trn_route", async () => {
    const r = await hr()("POST", "/v1/vat/trn-check", { trn: "12" });
    expect(r.status, r.text).toBe(200);
    expect(r.body).toMatchObject({ valid: false,
      problems: ["NOT_15_DIGITS"] });
  });
});
