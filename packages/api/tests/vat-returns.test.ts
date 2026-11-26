import { TAX_NOT_ADVICE, VAT201_LAYOUT_NOTE } from "@payroll/contract";
import { describe, expect, it } from "vitest";
import { withTenant } from "../src/db/tenant";
import { ALL_NONE, Q3, returnsWorld } from "./helpers/returns-world";
import { vatProfile } from "./helpers/seed-vat";
import { call, login, PASSWORD } from "./helpers/test-app";
import { purchase, sale } from "./helpers/vat-docs";

const codeOf = (r: { body: any }) => r.body.error?.code;

describe("VAT periods and returns", () => {
  it("periods_listed_with_due", async () => {
    const w = await returnsWorld("per");
    const r = await w.hr("GET", "/v1/vat/periods?from=2026-01-01" +
      "&to=2026-12-31");
    expect(r.status, r.text).toBe(200);
    expect(r.body.items.map((p: { start: string }) => p.start)).toEqual(
      ["2026-01-01", "2026-04-01", "2026-07-01", "2026-10-01"]);
    const q3 = r.body.items[2];
    expect(q3).toMatchObject({ end: "2026-09-30", dueDate: "2026-10-28",
      status: "open", returnId: null });
    expect(q3.dueRule.status).toBe("secondary");
    expect(r.body.items[3].status).toBe("open");
    const c = await w.compute();
    const again = await w.hr("GET", "/v1/vat/periods?from=2026-07-01" +
      "&to=2026-09-30");
    expect(again.body.items).toEqual([expect.objectContaining({
      status: "draft", returnId: c.body.id })]);
  });

  it("compute_defaults_incomplete", async () => {
    const w = await returnsWorld("inc");
    const r = await w.compute();
    expect(r.status, r.text).toBe(200);
    expect(r.body).toMatchObject({ status: "draft", version: 1,
      completeness: "incomplete", box12: null, box13: null, box14: null,
      documentCount: 2, layoutNote: VAT201_LAYOUT_NOTE,
      note: TAX_NOT_ADVICE, filed: null, periodEnd: "2026-09-30",
      dueDate: "2026-10-28" });
    expect(r.body.problems.map((p: { code: string }) => p.code))
      .toContain("FTA_BOX_NOT_ENTERED");
    expect(r.body.snapshotHash).toMatch(/^[0-9a-f]{64}$/);
  });

  it("compute_q3_complete", async () => {
    const w = await returnsWorld("cmp");
    const r = await w.completeQ3();
    expect(r.body).toMatchObject({ completeness: "complete", version: 2,
      box12: "50.00", box13: "5.00", box14: "45.00" });
    const box1 = r.body.boxes.filter((b: { box: string }) => b.box === "1");
    expect(box1).toHaveLength(7);
    expect(box1.find((b: { emirate: string }) => b.emirate === "DU"))
      .toMatchObject({ amount: "1000.00", vat: "50.00" });
    const get = await w.hr("GET", `/v1/vat/returns/${r.body.id}`);
    expect(get.body).toEqual(r.body);
  });

  it("future_and_unknown_periods_refused", async () => {
    const w = await returnsWorld("fut");
    expect(codeOf(await w.compute("2026-10-01"))).toBe("PERIOD_IN_FUTURE");
    expect(codeOf(await w.compute("2026-08-01"))).toBe("PERIOD_NOT_FOUND");
    expect(codeOf(await w.compute("2025-10-01"))).toBe("PERIOD_NOT_FOUND");
  });

  it("filed_period_locked (Review Focus 3)", async () => {
    const w = await returnsWorld("lock");
    const c = await w.completeQ3();
    const f = await w.markFiled(c.body.id);
    expect(f.status, f.text).toBe(200);
    expect(f.body).toMatchObject({ status: "marked-filed",
      filed: { filedOn: "2026-10-20", ftaReference: "FTA-REF-1",
        markedBy: w.s.owner.userId } });
    const add = await w.hr("POST", "/v1/vat/documents",
      sale(w.v.categories.stdSales, { documentNumber: "S-9" }));
    expect(add.status).toBe(409);
    expect(add.body.error).toMatchObject({ code: "PERIOD_FILED",
      detail: { periodStart: Q3 } });
    const doc = `/v1/vat/documents/${w.saleId}`;
    expect(codeOf(await w.hr("PATCH", doc, { description: "x" })))
      .toBe("PERIOD_FILED");
    expect(codeOf(await w.hr("POST", `${doc}/void`, { note: "wrong" })))
      .toBe("PERIOD_FILED");
    const later = await w.hr("POST", "/v1/vat/documents",
      sale(w.v.categories.stdSales, { documentNumber: "S-10",
        issueDate: "2026-10-05" }));
    expect(later.status, later.text).toBe(201);
    const move = await w.hr("PATCH", `/v1/vat/documents/${later.body.id}`,
      { taxDate: "2026-09-30" });
    expect(codeOf(move)).toBe("PERIOD_FILED");
    const credit = await w.hr("POST", "/v1/vat/documents",
      purchase(w.v.categories.stdPurchases, { kind: "credit-note",
        documentNumber: "CN-1", issueDate: "2026-10-05",
        originalDocumentNumber: "P-1", creditReason: "price corrected",
        correctsPeriodStart: Q3, claimedVat: "1.00", net: "20.00",
        vat: "1.00" }));
    expect(credit.status, credit.text).toBe(201);
    expect(codeOf(await w.compute())).toBe("RETURN_FILED");
    expect(codeOf(await w.putInputs(c.body.id))).toBe("RETURN_FILED");
    expect(codeOf(await w.markFiled(c.body.id))).toBe("RETURN_FILED");
  });

  it("correction_into_open_period_refused", async () => {
    const w = await returnsWorld("corr");
    const r = await w.hr("POST", "/v1/vat/documents",
      purchase(w.v.categories.stdPurchases, { kind: "credit-note",
        documentNumber: "CN-2", issueDate: "2026-10-05",
        originalDocumentNumber: "P-1", creditReason: "price corrected",
        correctsPeriodStart: "2026-10-01" }));
    expect(r.status).toBe(422);
    expect(r.body.error.detail.problems).toContain("CORRECTS_OPEN_PERIOD");
  });

  it("stale_return_refused (new document and edited claim)", async () => {
    const w = await returnsWorld("stale");
    const c = await w.completeQ3();
    await w.hr("POST", "/v1/vat/documents", sale(w.v.categories.stdSales,
      { documentNumber: "S-11", issueDate: "2026-09-01" }));
    expect(codeOf(await w.markFiled(c.body.id))).toBe("RETURN_STALE");
    const again = await w.completeQ3();
    await w.hr("PATCH", `/v1/vat/documents/${w.purchaseId}`,
      { claimedVat: "4.00" });
    expect(codeOf(await w.markFiled(again.body.id))).toBe("RETURN_STALE");
    const third = await w.completeQ3();
    await w.hr("PUT", `/v1/vat/documents/${w.purchaseId}/employee-expense`,
      { case: "transport", attestations: { "no-cash-alternative": false },
        expenseDate: "2026-10-01" });
    expect(codeOf(await w.markFiled(third.body.id))).toBe("RETURN_STALE");
  });

  it("incomplete_cannot_be_filed", async () => {
    const w = await returnsWorld("incf");
    const c = await w.compute();
    const r = await w.markFiled(c.body.id);
    expect(r.status).toBe(422);
    expect(codeOf(r)).toBe("RETURN_INCOMPLETE");
  });

  it("mark_filed_owner_mfa", async () => {
    const w = await returnsWorld("mfa");
    const c = await w.completeQ3();
    const path = `/v1/vat/returns/${c.body.id}/mark-filed`;
    const body = { filedOn: "2026-10-20", ftaReference: "R",
      checklistConfirmed: true };
    expect(codeOf(await w.hr("POST", path, body))).toBe("FORBIDDEN");
    const plain = await login(w.ctx.app, w.s.owner.email, PASSWORD);
    const r = await call(w.ctx.app, plain.body.token, w.s.companyId,
      "POST", path, body);
    expect(codeOf(r)).toBe("MFA_REQUIRED");
    const unconfirmed = await w.owner("POST", path, { ...body,
      checklistConfirmed: false });
    expect(unconfirmed.status).toBe(400);
  });

  it("decision17_mismatch_listed", async () => {
    const w = await returnsWorld("d17r");
    const a = await w.hr("PUT",
      `/v1/vat/documents/${w.purchaseId}/employee-expense`,
      { case: "transport", attestations: { "no-cash-alternative": false },
        expenseDate: "2026-10-01" });
    expect(a.body.mismatch, a.text).toBe(true);
    const r = await w.compute();
    expect(r.body.decision17Mismatches).toEqual([w.purchaseId]);
  });

  it("net_refund_period_signed (Review Focus 4)", async () => {
    const w = await returnsWorld("refund");
    await w.hr("POST", "/v1/vat/documents",
      purchase(w.v.categories.stdPurchases, { documentNumber: "P-big",
        net: "2000.00", vat: "100.00", claimedVat: "100.00" }));
    const c = await w.compute();
    const r = await w.putInputs(c.body.id, { ...ALL_NONE,
      refundRequested: true });
    expect(r.body).toMatchObject({ completeness: "complete",
      box14: "-55.00", box15: true });
  });

  it("calendar_change_cannot_overlap_a_filed_return", async () => {
    const w = await returnsWorld("ovl");
    const c = await w.completeQ3();
    await w.markFiled(c.body.id);
    const p = await w.owner("PUT", "/v1/tax-profile", { ...vatProfile({
      periodMonths: 1 }), expectedVersion: 1 });
    expect(p.status, p.text).toBe(200);
    expect(codeOf(await w.compute("2026-08-01")))
      .toBe("PERIOD_OVERLAPS_FILED");
  });

  it("a recompute after a calendar change takes the new period end",
    async () => {
      const w = await returnsWorld("recal");
      const q = await w.compute();
      expect(q.body.periodEnd).toBe("2026-09-30");
      await w.owner("PUT", "/v1/tax-profile", { ...vatProfile({
        periodMonths: 1 }), expectedVersion: 1 });
      const m = await w.compute(Q3);
      expect(m.body).toMatchObject({ id: q.body.id,
        periodEnd: "2026-07-31", documentCount: 0 });
    });

  it("two overlapping drafts cannot both be marked filed", async () => {
    const w = await returnsWorld("ovl2", { periodMonths: 1 });
    const aug = await w.compute("2026-08-01");
    const a = await w.putInputs(aug.body.id);
    expect(a.body.completeness, a.text).toBe("complete");
    await w.owner("PUT", "/v1/tax-profile", { ...vatProfile({
      periodMonths: 3 }), expectedVersion: 1 });
    const q3 = await w.completeQ3();
    expect((await w.markFiled(q3.body.id)).status).toBe(200);
    expect(codeOf(await w.markFiled(aug.body.id)))
      .toBe("PERIOD_OVERLAPS_FILED");
  });

  it("possible double counting is a warning (I2)", async () => {
    const w = await returnsWorld("dbl");
    await w.hr("POST", "/v1/vat/documents", purchase(
      w.v.categories.stdPurchases, { documentNumber: "EXP-x-0",
        counterpartyName: "Same supplier", issueDate: "2026-08-13",
        claimedVat: "5.00" }));
    const r = await w.compute();
    expect(r.body.warnings).toContainEqual({ code: "POSSIBLE_DOUBLE_COUNT",
      box: "9", periodStart: null });
  });

  it("double counting without a TRN: name, number, amount (N10)",
    async () => {
      const w = await returnsWorld("dbl-n10");
      const post = (over: Record<string, unknown>) => w.hr("POST",
        "/v1/vat/documents", purchase(w.v.categories.stdPurchases, {
          net: "200.00", vat: "10.00", ...over }));
      const a = await post({ counterpartyTrn: null,
        counterpartyName: "Corner Shop", documentNumber: "INV-9" });
      expect(a.status, a.text).toBe(201);
      const warned = async () => (await w.compute()).body.warnings.some(
        (x: { code: string }) => x.code === "POSSIBLE_DOUBLE_COUNT");
      const other = await post({ counterpartyTrn: null,
        counterpartyName: "Corner  shop.", documentNumber: "INV-10" });
      expect(other.status, other.text).toBe(201);
      expect(await warned()).toBe(false);
      const b = await post({ counterpartyName: "Corner  shop.",
        documentNumber: "inv 9" });
      expect(b.status, b.text).toBe(201);
      expect(await warned()).toBe(true);
    });

  it("a draft from an old calendar cannot be filed or changed (I6)",
    async () => {
      const w = await returnsWorld("i6a");
      const c = await w.completeQ3();
      const p = await w.owner("PUT", "/v1/tax-profile", { ...vatProfile({
        periodMonths: 1 }), expectedVersion: 1 });
      expect(p.status, p.text).toBe(200);
      expect(codeOf(await w.markFiled(c.body.id))).toBe("RETURN_STALE");
      expect(codeOf(await w.putInputs(c.body.id))).toBe("RETURN_STALE");
    });

  it("months covered by a filed quarter list as filed (I6)", async () => {
    const w = await returnsWorld("i6b");
    const c = await w.completeQ3();
    await w.markFiled(c.body.id);
    await w.owner("PUT", "/v1/tax-profile", { ...vatProfile({
      periodMonths: 1 }), expectedVersion: 1 });
    const r = await w.hr("GET", "/v1/vat/periods?from=2026-07-01" +
      "&to=2026-10-31");
    expect(r.body.items.map((x: { status: string; returnId: string }) =>
      [x.status, x.returnId])).toEqual([
      ["marked-filed", c.body.id], ["marked-filed", c.body.id],
      ["marked-filed", c.body.id], ["open", null]]);
  });

  it("a calendar that leaves unfiled months off any return is refused (N9)",
    async () => {
      const w = await returnsWorld("n9");
      const c = await w.completeQ3();
      await w.markFiled(c.body.id);
      const gap = await w.owner("PUT", "/v1/tax-profile", { ...vatProfile({
        firstPeriodStart: "2027-01-01" }), expectedVersion: 1 });
      expect(gap.status, gap.text).toBe(409);
      expect(codeOf(gap)).toBe("CALENDAR_LEAVES_GAP");
      const next = await w.owner("PUT", "/v1/tax-profile", {
        ...vatProfile({ firstPeriodStart: "2026-10-01", periodMonths: 1 }),
        expectedVersion: 1 });
      expect(next.status, next.text).toBe(200);
    });

  it("a calendar that splits a filed return is refused (I6)", async () => {
    const w = await returnsWorld("i6c");
    const c = await w.completeQ3();
    await w.markFiled(c.body.id);
    const r = await w.owner("PUT", "/v1/tax-profile", { ...vatProfile({
      firstPeriodStart: "2026-02-01" }), expectedVersion: 1 });
    expect(r.status).toBe(409);
    expect(codeOf(r)).toBe("CALENDAR_OVERLAPS_FILED");
  });

  it("an assessment in a filed period is refused (M1)", async () => {
    const w = await returnsWorld("m1");
    const c = await w.completeQ3();
    await w.markFiled(c.body.id);
    const r = await w.hr("PUT",
      `/v1/vat/documents/${w.purchaseId}/employee-expense`,
      { case: "transport", attestations: {} });
    expect(codeOf(r)).toBe("PERIOD_FILED");
  });

  it("a document whose claim is no longer approved is warned (M8)",
    async () => {
      const w = await returnsWorld("m8");
      await w.ctx.deps.db.query(`UPDATE vat_documents SET findings =
        '[{"code":"SOURCE_NO_LONGER_APPROVED","severity":"warning",
          "message":"x"}]' WHERE id = $1`, [w.purchaseId]);
      const r = await w.compute();
      expect(r.body.warnings).toContainEqual({
        code: "SOURCE_NO_LONGER_APPROVED", box: "9", periodStart: null });
    });

  it("filed_row_immutable", async () => {
    const w = await returnsWorld("imm");
    const c = await w.completeQ3();
    await w.markFiled(c.body.id);
    const upd = withTenant(w.ctx.deps.db, { companyId: w.s.companyId,
      userId: null }, (tx) => tx.query(
      "UPDATE vat_returns SET fta_reference = 'changed' WHERE id = $1",
      [c.body.id]));
    await expect(upd).rejects.toThrow(/marked-filed/);
  });

  it("return_audit_has_no_amounts", async () => {
    const w = await returnsWorld("raud");
    await w.completeQ3();
    const r = await w.owner("GET", "/v1/audit-events?limit=50");
    const ev = r.body.items.filter((e: { action: string }) =>
      e.action === "vat.return.computed");
    expect(ev[0].data).toEqual({ periodStart: Q3, version: 2,
      documentCount: 2 });
    expect(JSON.stringify(ev)).not.toContain("45.00");
  });
});
