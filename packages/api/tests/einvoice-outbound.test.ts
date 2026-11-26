import {
  EINVOICE_FIELD_NOTE,
  EINVOICE_PROVIDER_NOTE,
} from "@payroll/contract";
import { einvoiceIssueBy } from "@payroll/engine";
import { describe, expect, it } from "vitest";
import { nullProvider } from "../src/einvoicing/provider";
import { einvWorld, LINE } from "./helpers/einv";
import { ALL_NONE } from "./helpers/returns-world";
import { seedCompany } from "./helpers/seed";
import { asUser, seedVat } from "./helpers/seed-vat";
import { makeApp } from "./helpers/test-app";
import { sale } from "./helpers/vat-docs";

describe("outbound e-invoices (fake provider)", () => {
  it("send_accepted_creates_sale", async () => {
    const w = await einvWorld("eo1");
    const c = await w.create();
    expect(c.status, c.text).toBe(201);
    expect(c.body).toMatchObject({ status: "draft", revision: 1,
      direction: "outbound", totals: { net: "1000.00", vat: "50.00",
        gross: "1050.00" }, supplier: { name: "Sample Trading LLC",
        trn: "100000000000003" }, matchStatus: null });
    const r = await w.send(c.body.id, "k-1");
    expect(r.status, r.text).toBe(200);
    expect(r.body).toMatchObject({ status: "accepted",
      providerMessageId: "fake-1", providerErrors: [] });
    expect(w.fake.sent[0]).toMatchObject({ idempotencyKey:
      `${c.body.id}:1`, sender: { scheme: "0235", id: "1000000000" },
      receiver: { scheme: "0235", id: "2000000000" } });
    expect(w.fake.sent[0]!.document).toMatchObject({ currency: "AED",
      number: "INV-1", totals: { gross: "1050.00" } });
    const d = await w.hr("GET", `/v1/vat/documents/${r.body.vatDocumentId}`);
    expect(d.body).toMatchObject({ source: "einvoice-sent",
      sourceRef: c.body.id, net: "1000.00", vat: "50.00",
      direction: "sale", taxDate: "2026-11-20", claimedVat: null });
  });

  it("send_retry_reuses_key (Review Focus 2)", async () => {
    const w = await einvWorld("eo2");
    const c = await w.create();
    const a = await w.send(c.body.id, "k-1");
    const b = await w.send(c.body.id, "k-1");
    expect(b.status).toBe(200);
    expect(b.body).toEqual(a.body);
    expect(w.fake.sent).toHaveLength(1);
    const c2 = await w.create({ number: "INV-2" });
    const [x, y] = await Promise.all([w.send(c2.body.id, "k-2"),
      w.send(c2.body.id, "k-2")]);
    expect([x.status, y.status]).toEqual([200, 200]);
    expect(x.body).toEqual(y.body);
    expect(w.fake.sent).toHaveLength(2);
    const other = await w.send(c2.body.id, "k-1");
    expect(other.body.error.code).toBe("IDEMPOTENCY_KEY_REUSED");
  });

  it("rejected_then_resend_bumps_revision", async () => {
    const w = await einvWorld("eo3");
    w.fake.script = [{ kind: "rejected", errors: [{ code: "BR-01",
      message: "missing field" }] }];
    const c = await w.create();
    const r1 = await w.send(c.body.id, "a");
    expect(r1.body).toMatchObject({ status: "rejected", revision: 1,
      providerErrors: [{ code: "BR-01" }], vatDocumentId: null });
    const r2 = await w.send(c.body.id, "b");
    expect(r2.body).toMatchObject({ status: "accepted", revision: 2 });
    expect(w.fake.sent[1]!.idempotencyKey).toBe(`${c.body.id}:2`);
  });

  it("unavailable_is_failed_and_kept", async () => {
    const w = await einvWorld("eo4");
    w.fake.script = [{ kind: "unavailable" }];
    const c = await w.create();
    const r = await w.send(c.body.id, "a");
    expect(r.status, r.text).toBe(200);
    expect(r.body.status).toBe("failed");
    expect(r.body.providerErrors[0].code).toBe("PROVIDER_UNAVAILABLE");
    const g = await w.hr("GET", `/v1/einvoices/${c.body.id}`);
    expect(g.body.status).toBe("failed");
    const again = await w.send(c.body.id, "b");
    expect(again.body).toMatchObject({ status: "accepted", revision: 1 });
    expect(w.fake.sent.map((e) => e.idempotencyKey)).toEqual(
      [`${c.body.id}:1`, `${c.body.id}:1`]);
  });

  for (const [name, res, id] of [
    ["accepted with a bad flag", { kind: "accepted", messageId: "p-1",
      taxDataReported: { x: 1 } }, "p-1"],
    ["accepted with a string flag", { kind: "accepted", messageId: "p-1",
      taxDataReported: "maybe" }, "p-1"],
    ["accepted with a long id", { kind: "accepted",
      messageId: "x".repeat(201), taxDataReported: true }, null],
  ] as const) {
    it(`a malformed acceptance (${name}) is accepted with a finding (N2)`,
      async () => {
        const w = await einvWorld(`eo-n2-${name.length}`);
        const c = await w.create();
        w.fake.script = [res as never];
        const r = await w.send(c.body.id, "k-1");
        expect(r.status, r.text).toBe(200);
        expect(r.body).toMatchObject({ status: "accepted",
          providerMessageId: id, taxDataReported: null,
          providerErrors: [{ code: "PROVIDER_RESPONSE_MALFORMED" }] });
        expect(r.body.vatDocumentId).not.toBeNull();
        for (const k of ["k-2", "k-3"]) {
          const again = await w.send(c.body.id, k);
          expect(again.body.error.code).toBe("EINVOICE_NOT_DRAFT");
        }
        expect(w.fake.sent).toHaveLength(1);
      });
  }

  for (const [name, res] of [
    ["rejected with a lone surrogate", { kind: "rejected",
      errors: [{ code: "E1", message: "bad \ud800 field" }] }],
    ["an unknown kind", { kind: "queued" }],
  ] as const) {
    it(`a malformed provider result (${name}) is a failure (I1)`,
      async () => {
        const w = await einvWorld(`eo-i1-${name.length}`);
        const c = await w.create();
        w.fake.script = [res as never];
        const r = await w.send(c.body.id, "k-1");
        expect(r.status, r.text).toBe(200);
        expect(r.body).toMatchObject({ status: "failed",
          vatDocumentId: null, providerMessageId: null,
          providerErrors: [{ code: "PROVIDER_RESPONSE_INVALID" }] });
        // A retry keeps the revision key, so a provider that did take
        // the invoice cannot be asked to issue it twice.
        const again = await w.send(c.body.id, "k-2");
        expect(again.body.status).toBe("failed");
        expect(w.fake.sent.map((e) => e.idempotencyKey)).toEqual(
          [`${c.body.id}:1`, `${c.body.id}:1`]);
      });
  }

  it("send_prechecks_before_provider", async () => {
    const w = await einvWorld("eo5");
    await w.hr("POST", "/v1/vat/documents", sale(w.v.categories.stdSales));
    const ret = await w.hr("POST", "/v1/vat/returns",
      { periodStart: "2026-07-01" });
    await w.hr("PUT", `/v1/vat/returns/${ret.body.id}/inputs`, ALL_NONE);
    const f = await asUser(w.ctx, w.s, w.s.owner)("POST",
      `/v1/vat/returns/${ret.body.id}/mark-filed`, { filedOn: "2026-10-20",
        ftaReference: "R", checklistConfirmed: true });
    expect(f.status, f.text).toBe(200);
    const c = await w.create({ transactionDate: "2026-08-20",
      issueDate: "2026-08-20" });
    const r = await w.send(c.body.id, "a");
    expect(r.body.error.code).toBe("PERIOD_FILED");
    expect(w.fake.sent).toHaveLength(0);
    const g = await einvWorld("eo5g", { profile: { taxGroupMember: true } });
    const gc = await g.create();
    const gr = await g.send(gc.body.id, "a");
    expect(gr.body.error.code).toBe("TAX_GROUP_TIN_NOT_USABLE");
    expect(g.fake.sent).toHaveLength(0);
    const dup = await w.create({ number: "S-1" });
    expect((await w.send(dup.body.id, "d")).body.error.code)
      .toBe("VAT_DOCUMENT_DUPLICATE");
    expect(w.fake.sent).toHaveLength(0);
  });

  it("mixed_treatment_refused", async () => {
    const w = await einvWorld("eo6");
    const r = await w.create({ lines: [LINE, { ...LINE,
      treatment: "zero-rated", vat: "0.00" }] });
    expect(r.status).toBe(422);
    expect(r.body.error.code).toBe("EINVOICE_INVALID");
    expect(r.body.error.detail.problems).toEqual(
      ["LINE_TREATMENT_MISMATCH:1"]);
  });

  it("credit_note_becomes_ledger_credit_note", async () => {
    const w = await einvWorld("eo7");
    const c = await w.create({ type: "credit-note", number: "CN-1",
      precedingInvoiceNumber: "INV-1", creditReason: "returned goods" });
    const r = await w.send(c.body.id, "a");
    const d = await w.hr("GET", `/v1/vat/documents/${r.body.vatDocumentId}`);
    expect(d.body).toMatchObject({ kind: "credit-note",
      originalDocumentNumber: "INV-1", creditReason: "returned goods" });
  });

  it("null_provider_409", async () => {
    const ctx = await makeApp({ start: "2026-11-26T08:00:00.000Z",
      provider: nullProvider });
    const s = await seedCompany(ctx, "eonull");
    const v = await seedVat(ctx, s);
    const hr = asUser(ctx, s, s.hr);
    const c = await hr("POST", "/v1/einvoices", (await import(
      "./helpers/einv")).draft(v.categories.stdSales));
    const r = await hr("POST", `/v1/einvoices/${c.body.id}/send`,
      undefined, { "idempotency-key": "a" });
    expect(r.status).toBe(409);
    expect(r.body.error.code).toBe("PROVIDER_NOT_CONFIGURED");
    expect((await hr("GET", `/v1/einvoices/${c.body.id}`)).body.status)
      .toBe("draft");
    const sy = await hr("POST", "/v1/einvoices/sync");
    expect(sy.body.error.code).toBe("PROVIDER_NOT_CONFIGURED");
  });

  it("sent_invoice_cannot_resend and number taken", async () => {
    const w = await einvWorld("eo8");
    const c = await w.create();
    await w.send(c.body.id, "a");
    const r = await w.send(c.body.id, "b");
    expect(r.body.error.code).toBe("EINVOICE_NOT_DRAFT");
    expect((await w.create()).body.error.code)
      .toBe("EINVOICE_NUMBER_TAKEN");
  });

  it("linked_document_frozen", async () => {
    const w = await einvWorld("eo9");
    const c = await w.create();
    const r = await w.send(c.body.id, "a");
    const path = `/v1/vat/documents/${r.body.vatDocumentId}`;
    expect((await w.hr("POST", `${path}/void`, { note: "wrong" })).body
      .error.code).toBe("VAT_DOCUMENT_LINKED");
    expect((await w.hr("PATCH", path, { net: "1.00", vat: "0.05" })).body
      .error.code).toBe("VAT_DOCUMENT_LINKED");
  });

  it("a sent invoice's document keeps every tax field (M3)", async () => {
    const w = await einvWorld("eo-m3");
    const c = await w.create();
    const r = await w.send(c.body.id, "a");
    const path = `/v1/vat/documents/${r.body.vatDocumentId}`;
    for (const patch of [{ emirate: "AZ" }, { taxDate: "2026-11-21" },
      { counterpartyTrn: null }, { documentNumber: "X-1" }]) {
      const p = await w.hr("PATCH", path, patch);
      expect(p.body.error?.code, JSON.stringify(patch))
        .toBe("VAT_DOCUMENT_LINKED");
    }
    const ok = await w.hr("PATCH", path, { description: "noted" });
    expect(ok.status, ok.text).toBe(200);
  });

  it("issue_by_set and notes_present", async () => {
    const w = await einvWorld("eo10");
    const c = await w.create();
    expect(c.body.issueBy).toBe(einvoiceIssueBy("2026-11-20", []).value);
    expect(c.body.fieldNote).toBe(EINVOICE_FIELD_NOTE);
    expect(c.body.providerNote).toBe(EINVOICE_PROVIDER_NOTE);
    const early = await w.create({ number: "OLD-1",
      transactionDate: "2026-03-01", issueDate: "2026-03-01" });
    expect(early.body.issueBy).toBeNull();
  });

  it("buyer_without_trn_is_refused_before_create", async () => {
    const w = await einvWorld("eo11");
    const r = await w.create({ buyer: { name: "Walk-in", trn: null,
      tradeLicenceNumber: null, address: { line1: "1", city: "Riyadh",
        emirate: null, country: "SA" } } });
    expect(r.status, r.text).toBe(201);
    const s = await w.send(r.body.id, "a");
    expect(s.body.error.code).toBe("EINVOICE_BUYER_NO_PARTICIPANT");
    expect(w.fake.sent).toHaveLength(0);
  });
});
