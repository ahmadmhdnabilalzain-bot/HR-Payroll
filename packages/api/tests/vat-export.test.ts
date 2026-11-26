import { Vat201Export, VAT_EXPORT_NOTE } from "@payroll/contract";
import { describe, expect, it } from "vitest";
import { ALL_NONE, returnsWorld } from "./helpers/returns-world";
import { vatProfile } from "./helpers/seed-vat";
import { call, login, PASSWORD } from "./helpers/test-app";
import { purchase } from "./helpers/vat-docs";

const lines = (text: string) => text.replace(/^﻿/, "")
  .split("\r\n");
const quoted = (s: string) => `"${s.replace(/"/g, "\"\"")}"`;

describe("VAT export and checklist", () => {
  it("export_json_shape", async () => {
    const w = await returnsWorld("exj");
    const c = await w.completeQ3();
    const r = await w.hr("GET", `/v1/vat/returns/${c.body.id}/export`);
    expect(r.status, r.text).toBe(200);
    const parsed = Vat201Export.parse(r.body);
    expect(parsed).toMatchObject({ schema: "payroll.vat201.v1",
      trn: "100000000000003", legalName: "Sample Trading LLC",
      box14: "45.00", completeness: "complete", note: VAT_EXPORT_NOTE });
    const j = await w.hr("GET",
      `/v1/vat/returns/${c.body.id}/export?format=json`);
    expect(j.body).toEqual(r.body);
  });

  it("export_csv_header", async () => {
    const w = await returnsWorld("exc");
    const c = await w.completeQ3();
    const r = await w.hr("GET",
      `/v1/vat/returns/${c.body.id}/export?format=csv`);
    expect(r.status, r.text).toBe(200);
    expect(r.headers.get("content-type")).toContain("text/csv");
    expect(r.headers.get("content-disposition")).toContain("attachment");
    const l = lines(r.text);
    expect(l[0]).toBe(quoted(VAT_EXPORT_NOTE));
    expect(l[2]).toBe("box,emirate,label,amount,vat,adjustment");
    expect(l).toContain("14,,Payable tax,,45.00,");
  });

  it("export_keeps_negative_box14 (Review Focus 4)", async () => {
    const w = await returnsWorld("exn");
    await w.hr("POST", "/v1/vat/documents",
      purchase(w.v.categories.stdPurchases, { documentNumber: "P-big",
        net: "2000.00", vat: "100.00", claimedVat: "100.00" }));
    const c = await w.compute();
    await w.putInputs(c.body.id, { ...ALL_NONE, refundRequested: true });
    const j = await w.hr("GET", `/v1/vat/returns/${c.body.id}/export`);
    expect(j.body.box14).toBe("-55.00");
    const r = await w.hr("GET",
      `/v1/vat/returns/${c.body.id}/export?format=csv`);
    expect(lines(r.text)).toContain("14,,Payable tax,,-55.00,");
    expect(r.text).not.toContain("'-55.00");
  });

  it("register_neutralises_formulas", async () => {
    const w = await returnsWorld("exf");
    await w.hr("POST", "/v1/vat/documents",
      purchase(w.v.categories.stdPurchases, { documentNumber: "P-f",
        counterpartyName: "=HYPERLINK(1)", claimedVat: "5.00" }));
    const c = await w.compute();
    const r = await w.hr("GET",
      `/v1/vat/returns/${c.body.id}/documents?format=csv`);
    expect(r.status, r.text).toBe(200);
    expect(r.text).toContain("'=HYPERLINK(1)");
    const j = await w.hr("GET", `/v1/vat/returns/${c.body.id}/documents`);
    expect(j.body.rows).toHaveLength(3);
    expect(j.body.rows.find((x: { documentNumber: string }) =>
      x.documentNumber === "S-1").box).toBe("1");
  });

  it("a stale draft is not exported; the register is the return's (I4)",
    async () => {
      const w = await returnsWorld("exs");
      const c = await w.completeQ3();
      await w.hr("POST", "/v1/vat/documents", purchase(
        w.v.categories.stdPurchases, { documentNumber: "P-late",
          issueDate: "2026-09-02", claimedVat: "5.00" }));
      for (const p of ["export", "documents", "export?format=csv"]) {
        const r = await w.hr("GET", `/v1/vat/returns/${c.body.id}/${p}`);
        expect(r.status, p).toBe(409);
        expect(r.body.error.code, p).toBe("RETURN_STALE");
      }
      const again = await w.completeQ3();
      const reg = await w.hr("GET",
        `/v1/vat/returns/${again.body.id}/documents`);
      expect(reg.body.rows).toHaveLength(again.body.documentCount);
      expect(reg.body.rows).toHaveLength(3);
    });

  it("GET and checklist mark a stale draft (N8)", async () => {
    const w = await returnsWorld("ex-n8a");
    const c = await w.completeQ3();
    const fresh = await w.hr("GET", `/v1/vat/returns/${c.body.id}`);
    expect(fresh.body.stale).toBe(false);
    await w.hr("POST", "/v1/vat/documents", purchase(
      w.v.categories.stdPurchases, { documentNumber: "P-late",
        issueDate: "2026-09-02", claimedVat: "5.00" }));
    const g = await w.hr("GET", `/v1/vat/returns/${c.body.id}`);
    expect(g.status, g.text).toBe(200);
    expect(g.body.stale).toBe(true);
    const list = await w.hr("GET",
      `/v1/vat/returns/${c.body.id}/checklist`);
    expect(list.body.items[0]).toMatchObject({ id: "up-to-date",
      done: false });
    const again = await w.completeQ3();
    expect(again.body.stale).toBe(false);
    const ok = await w.hr("GET", `/v1/vat/returns/${c.body.id}/checklist`);
    expect(ok.body.items[0]).toMatchObject({ id: "up-to-date",
      done: true });
  });

  it("a draft whose period left the calendar is not exported (N8)",
    async () => {
      const w = await returnsWorld("ex-n8b");
      const c = await w.completeQ3();
      const p = await w.owner("PUT", "/v1/tax-profile", { ...vatProfile({
        firstPeriodStart: "2026-02-01" }), expectedVersion: 1 });
      expect(p.status, p.text).toBe(200);
      for (const x of ["export", "documents", "export?format=csv"]) {
        const r = await w.hr("GET", `/v1/vat/returns/${c.body.id}/${x}`);
        expect(r.status, x).toBe(409);
        expect(r.body.error.code, x).toBe("RETURN_STALE");
      }
      const g = await w.hr("GET", `/v1/vat/returns/${c.body.id}`);
      expect(g.body.stale).toBe(true);
    });

  it("a filed return reads and exports with an incomplete calendar (N8)",
    async () => {
      const w = await returnsWorld("ex-n8c");
      const c = await w.completeQ3();
      expect((await w.markFiled(c.body.id)).status).toBe(200);
      const p = await w.owner("PUT", "/v1/tax-profile", { ...vatProfile({
        periodMonths: null }), expectedVersion: 1 });
      expect(p.status, p.text).toBe(200);
      const g = await w.hr("GET", `/v1/vat/returns/${c.body.id}`);
      expect(g.status, g.text).toBe(200);
      expect(g.body.stale).toBe(false);
      for (const x of ["export", "documents", "checklist"]) {
        const r = await w.hr("GET", `/v1/vat/returns/${c.body.id}/${x}`);
        expect(r.status, `${x} ${r.text}`).toBe(200);
      }
    });

  it("a filed return exports the TRN and name it was filed with (M2)",
    async () => {
      const w = await returnsWorld("exm2");
      const c = await w.completeQ3();
      await w.markFiled(c.body.id);
      const p = await w.owner("PUT", "/v1/tax-profile", { ...vatProfile({
        legalName: "Renamed Trading LLC" }), expectedVersion: 1 });
      expect(p.status, p.text).toBe(200);
      const r = await w.hr("GET", `/v1/vat/returns/${c.body.id}/export`);
      expect(r.body).toMatchObject({ legalName: "Sample Trading LLC",
        trn: "100000000000003" });
    });

  it("export_needs_mfa", async () => {
    const w = await returnsWorld("exm");
    const c = await w.completeQ3();
    const plain = await login(w.ctx.app, w.s.hr.email, PASSWORD);
    for (const p of ["export", "documents"]) {
      const r = await call(w.ctx.app, plain.body.token, w.s.companyId,
        "GET", `/v1/vat/returns/${c.body.id}/${p}`);
      expect(r.body.error.code, p).toBe("MFA_REQUIRED");
    }
  });

  it("checklist_items", async () => {
    const w = await returnsWorld("chk");
    const c = await w.completeQ3();
    const r = await w.hr("GET", `/v1/vat/returns/${c.body.id}/checklist`);
    expect(r.status, r.text).toBe(200);
    expect(r.body.items.map((i: { id: string }) => i.id)).toEqual([
      "up-to-date", "check-layout", "box1-emirates", "fta-boxes",
      "input-tax-decided",
      "decision17-review", "pay-by-due", "record-reference"]);
    const by = (id: string) => r.body.items.find((i: { id: string }) =>
      i.id === id);
    expect(by("pay-by-due").text).toContain("2026-10-28");
    // The due rule is shown with its source status, not as fact (M11).
    expect(by("pay-by-due").text).toContain("secondary");
    expect(by("check-layout").done).toBeNull();
    expect(by("input-tax-decided").done).toBe(true);
    expect(by("record-reference").done).toBe(false);
    expect(r.body.note).toBe(VAT_EXPORT_NOTE);
  });

  it("checklist_refund_and_corrections_items", async () => {
    const w = await returnsWorld("chk2");
    await w.hr("POST", "/v1/vat/documents",
      purchase(w.v.categories.stdPurchases, { documentNumber: "P-big",
        net: "2000.00", vat: "100.00", claimedVat: "100.00" }));
    const c = await w.compute();
    await w.putInputs(c.body.id, { ...ALL_NONE, refundRequested: true });
    const r = await w.hr("GET", `/v1/vat/returns/${c.body.id}/checklist`);
    expect(r.body.items.map((i: { id: string }) => i.id))
      .toContain("refund-choice");
  });

  it("no_submission_words", async () => {
    const w = await returnsWorld("words");
    const c = await w.completeQ3();
    const id = c.body.id;
    for (const p of [`${id}/export`, `${id}/export?format=csv`,
      `${id}/documents`, `${id}/checklist`, id]) {
      const r = await w.hr("GET", `/v1/vat/returns/${p}`);
      expect(r.text.toLowerCase()).not.toMatch(/submitted|compliant/);
    }
  });

  it("export_audited_with_format_only", async () => {
    const w = await returnsWorld("exa");
    const c = await w.completeQ3();
    await w.hr("GET", `/v1/vat/returns/${c.body.id}/export?format=csv`);
    const r = await w.owner("GET", "/v1/audit-events?limit=20");
    const ev = r.body.items.find((e: { action: string }) =>
      e.action === "vat.return.exported");
    expect(ev.data).toEqual({ format: "csv", exportOf: "return" });
  });
});
