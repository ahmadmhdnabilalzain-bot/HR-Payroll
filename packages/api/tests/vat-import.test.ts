import { describe, expect, it } from "vitest";
import { seedCompany } from "./helpers/seed";
import { asUser, seedVatWithClaim } from "./helpers/seed-vat";
import { makeApp } from "./helpers/test-app";

const NOV = "2026-11-26T08:00:00.000Z";
const RANGE = { from: "2026-10-01", to: "2026-10-31" };

async function world(name: string) {
  const ctx = await makeApp({ start: NOV });
  const s = await seedCompany(ctx, name);
  const v = await seedVatWithClaim(ctx, s);
  const hr = asUser(ctx, s, s.hr);
  const imp = (r = RANGE) => hr("POST",
    "/v1/vat/documents/import-expenses", r);
  const rows = () => ctx.deps.db.query<{ source_ref: string;
    status: string }>("SELECT source_ref, status FROM vat_documents " +
    "WHERE company_id = $1 AND source = 'expense-claim'", [s.companyId]);
  return { ctx, s, v, hr, imp, rows };
}

describe("expense VAT import", () => {
  it("import_creates_purchase", async () => {
    const w = await world("imp1");
    const r = await w.imp();
    expect(r.status, r.text).toBe(200);
    expect(r.body).toEqual({ created: 1, existing: 0, skipped: [],
      flagged: 0 });
    const list = await w.hr("GET", "/v1/vat/documents?source=expense-claim");
    expect(list.body.items).toHaveLength(1);
    expect(list.body.items[0]).toMatchObject({ direction: "purchase",
      net: "100.00", vat: "5.00", claimedVat: null,
      source: "expense-claim", categoryId: w.v.categories.stdPurchases,
      kind: "tax-invoice", counterpartyTrn: "100000000000011",
      taxDate: "2026-10-15",
      sourceRef: `${w.v.claimId}:${w.v.itemId}` });
    expect(list.body.items[0].documentNumber).toBe(
      `EXP-${w.v.claimId}-0`);
  });

  it("import_expenses_idempotent (Review Focus 1)", async () => {
    const w = await world("imp2");
    await w.imp();
    const r = await w.imp();
    expect(r.body).toMatchObject({ created: 0, existing: 1 });
    expect(await w.rows()).toHaveLength(1);
  });

  it("import_expenses_concurrent_once (Review Focus 1)", async () => {
    const w = await world("imp3");
    const [a, b] = await Promise.all([w.imp(), w.imp()]);
    expect([a.status, b.status]).toEqual([200, 200]);
    expect([a.body.created, b.body.created].sort()).toEqual([0, 1]);
    expect(a.body.existing + b.body.existing).toBe(1);
    expect(await w.rows()).toHaveLength(1);
  });

  it("import_skips_unmapped", async () => {
    const w = await world("imp4");
    const p = await w.hr("GET", "/v1/tax-profile");
    const { version, tin: _t, trnNote: _n, note: _x, ...body } = p.body;
    await asUser(w.ctx, w.s, w.s.owner)("PUT", "/v1/tax-profile",
      { ...body, expenseCategoryMap: [], expectedVersion: version });
    const r = await w.imp();
    expect(r.body.created).toBe(0);
    expect(r.body.skipped).toEqual([{ claimId: w.v.claimId,
      itemId: w.v.itemId, reason: "category-not-mapped" }]);
  });

  it("import_skips_draft_and_rejected", async () => {
    const w = await world("imp5");
    await w.ctx.deps.db.query(
      `INSERT INTO expense_claims (id, company_id, employee_id, title,
         status, revision, created_by, created_at, total, vat_total, flags)
       SELECT '00000000-0000-4000-8000-00000000d0d0', company_id,
         employee_id, 'Draft', 'draft', 1, created_by, created_at, total,
         vat_total, flags FROM expense_claims WHERE id = $1`,
      [w.v.claimId]);
    await w.ctx.deps.db.query(
      `INSERT INTO expense_items (id, company_id, claim_id, revision, idx,
         kind, category_id, date, description, amount, vat_amount,
         supplier_trn)
       SELECT '00000000-0000-4000-8000-00000000d0d1', company_id,
         '00000000-0000-4000-8000-00000000d0d0', 1, 0, kind, category_id,
         date, description, amount, vat_amount, supplier_trn
       FROM expense_items WHERE id = $1`, [w.v.itemId]);
    const r = await w.imp();
    expect(r.body).toMatchObject({ created: 1, skipped: [] });
  });

  it("import_range_limit", async () => {
    const w = await world("imp6");
    const r = await w.imp({ from: "2025-10-01", to: "2026-10-03" });
    expect(r.status).toBe(400);
    const ok = await w.imp({ from: "2025-10-01", to: "2026-10-02" });
    expect(ok.status, ok.text).toBe(200);
  });

  it("import_flags_source_no_longer_approved", async () => {
    const w = await world("imp7");
    await w.imp();
    await w.ctx.deps.db.query(
      "UPDATE expense_claims SET status = 'rejected' WHERE id = $1",
      [w.v.claimId]);
    const r = await w.imp();
    expect(r.body).toMatchObject({ created: 0, existing: 0, flagged: 1 });
    const list = await w.hr("GET", "/v1/vat/documents?source=expense-claim");
    expect(list.body.items[0].status).toBe("active");
    expect(list.body.items[0].findings.map((f: { code: string }) =>
      f.code)).toContain("SOURCE_NO_LONGER_APPROVED");
    const again = await w.imp();
    expect(again.body.flagged).toBe(1);
    const doc = await w.hr("GET", "/v1/vat/documents?source=expense-claim");
    expect(doc.body.items[0].findings.filter((f: { code: string }) =>
      f.code === "SOURCE_NO_LONGER_APPROVED")).toHaveLength(1);
  });

  it("a claim withdrawn after the compute makes the draft stale (N7)",
    async () => {
      const ctx = await makeApp({ start: "2027-02-10T08:00:00.000Z" });
      const s = await seedCompany(ctx, "imp-n7");
      const v = await seedVatWithClaim(ctx, s);
      const hr = asUser(ctx, s, s.hr);
      const owner = asUser(ctx, s, s.owner);
      await hr("POST", "/v1/vat/documents/import-expenses", RANGE);
      // Claimed VAT 5.00 (fils), so the return is complete.
      await ctx.deps.db.query(`UPDATE vat_documents SET claimed_vat = 500
        WHERE company_id = $1 AND source = 'expense-claim'`, [s.companyId]);
      const none = { kind: "none" };
      const inputs = { box2: none, box6: none, box7: none,
        adjustments: {}, refundRequested: false };
      const compute = async () => {
        const c = await hr("POST", "/v1/vat/returns",
          { periodStart: "2026-10-01" });
        expect(c.status, c.text).toBe(200);
        return hr("PUT", `/v1/vat/returns/${c.body.id}/inputs`, inputs);
      };
      const first = await compute();
      expect(first.status, first.text).toBe(200);
      expect(first.body.warnings.map((x: { code: string }) =>
        x.code)).not.toContain("SOURCE_NO_LONGER_APPROVED");
      // As the review did: the claim is withdrawn outside this plan.
      await ctx.deps.db.query(
        "UPDATE expense_claims SET status = 'cancelled' WHERE id = $1",
        [v.claimId]);
      const file = () => owner("POST",
        `/v1/vat/returns/${first.body.id}/mark-filed`,
        { filedOn: "2027-01-20", ftaReference: "FTA-N7",
          checklistConfirmed: true });
      const stale = await file();
      expect(stale.status, stale.text).toBe(409);
      expect(stale.body.error.code).toBe("RETURN_STALE");
      const again = await compute();
      expect(again.body.warnings).toContainEqual({
        code: "SOURCE_NO_LONGER_APPROVED", box: "9", periodStart: null });
      const filed = await file();
      expect(filed.status, filed.text).toBe(200);
      expect(filed.body.warnings.map((x: { code: string }) =>
        x.code)).toContain("SOURCE_NO_LONGER_APPROVED");
    });

  // Not finished (stopped for the demo): a reimbursed claim needs a
  // pay run under Plan 8's CHECK and trigger; see the build report.
  it.todo("a claim reimbursed after the compute does not stale it (N7)");

  it("import_audit_counts_only", async () => {
    const w = await world("imp8");
    await w.imp();
    const r = await asUser(w.ctx, w.s, w.s.owner)("GET",
      "/v1/audit-events?limit=20");
    const ev = r.body.items.find((e: { action: string }) =>
      e.action === "vat.documents.imported");
    expect(ev.data).toEqual({ created: 1, existing: 0, skipped: 0,
      flagged: 0 });
  });
});
