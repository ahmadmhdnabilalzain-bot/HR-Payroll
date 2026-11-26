import { routeById } from "@payroll/contract";
import { describe, expect, it } from "vitest";
import {
  ADDRESS,
  canonical,
  einvWorld,
  type EinvWorld,
} from "./helpers/einv";
import { ALL_NONE } from "./helpers/returns-world";
import type { FakeEInvoiceProvider } from
  "../src/einvoicing/fake-provider";
import { seedCompany } from "./helpers/seed";
import { asUser, seedVatWithClaim } from "./helpers/seed-vat";
import { makeApp } from "./helpers/test-app";
import { purchase } from "./helpers/vat-docs";

const ME = { scheme: "0235", id: "1000000000" };
const OWN = "100000000000003";

/** A seeded purchase SUP-1 from the supplier, then one received. */
async function world(name: string, over: Record<string, unknown> = {}) {
  const w = await einvWorld(name);
  const p = await w.hr("POST", "/v1/vat/documents",
    purchase(w.v.categories.stdPurchases, { documentNumber: "SUP-1",
      issueDate: "2026-11-10", counterpartyName: "Supplier LLC" }));
  w.fake.deliver(ME, { messageId: "m-1", receivedAt: "2026-11-25T08:00:00Z",
    payload: canonical(OWN, over) });
  await w.sync();
  const list = await w.hr("GET", "/v1/einvoices?direction=inbound");
  return { w, purchaseId: p.body.id as string,
    inv: list.body.items[0].id as string };
}

const act = (w: EinvWorld, id: string, what: string, body?: unknown) =>
  w.hr("POST", `/v1/einvoices/${id}/${what}`, body);

describe("received e-invoice matching", () => {
  it("sync_marks_suggested", async () => {
    const { w, inv, purchaseId } = await world("em1");
    const g = await w.hr("GET", `/v1/einvoices/${inv}`);
    expect(g.body.matchStatus).toBe("suggested");
    expect(g.body.vatDocumentId).toBeNull();
    const s = await w.hr("GET", `/v1/einvoices/${inv}/match-suggestions`);
    expect(s.status, s.text).toBe(200);
    expect(s.body.suggestions[0]).toMatchObject({ vatDocumentId:
      purchaseId, rank: "exact" });
    const q = await w.hr("GET", "/v1/einvoices?matchStatus=suggested");
    expect(q.body.items).toHaveLength(1);
  });

  it("match_then_unmatch", async () => {
    const { w, inv, purchaseId } = await world("em2");
    const m = await act(w, inv, "match", { vatDocumentId: purchaseId });
    expect(m.status, m.text).toBe(200);
    expect(m.body).toMatchObject({ matchStatus: "matched",
      vatDocumentId: purchaseId });
    expect((await act(w, inv, "match", { vatDocumentId: purchaseId })).body
      .error.code).toBe("ALREADY_MATCHED");
    const frozen = await w.hr("POST", `/v1/vat/documents/${purchaseId}/void`,
      { note: "wrong" });
    expect(frozen.body.error.code).toBe("VAT_DOCUMENT_LINKED");
    const u = await act(w, inv, "unmatch");
    expect(u.body).toMatchObject({ matchStatus: "unmatched",
      vatDocumentId: null });
    expect((await act(w, inv, "unmatch")).body.error.code)
      .toBe("NOT_MATCHED");
  });

  it("match_taken_409", async () => {
    const { w, inv, purchaseId } = await world("em3");
    w.fake.deliver(ME, { messageId: "m-2", receivedAt: "x",
      payload: canonical(OWN, { number: "SUP-2" }) });
    await w.sync();
    const all = await w.hr("GET", "/v1/einvoices?direction=inbound");
    const second = all.body.items.find((x: { number: string }) =>
      x.number === "SUP-2").id;
    await act(w, inv, "match", { vatDocumentId: purchaseId });
    const r = await act(w, second, "match", { vatDocumentId: purchaseId });
    expect(r.status).toBe(409);
    expect(r.body.error.code).toBe("MATCH_TAKEN");
  });

  it("create_purchase_from_invoice", async () => {
    const { w, purchaseId } = await world("em4", { number: "SUP-9" });
    const inv = (await w.hr("GET", "/v1/einvoices?direction=inbound")).body
      .items[0].id;
    const cat = { categoryId: w.v.categories.stdPurchases };
    const refused = await act(w, inv, "create-purchase", cat);
    expect(refused.status).toBe(409);
    expect(refused.body.error).toMatchObject({
      code: "POSSIBLE_DUPLICATE_PURCHASE",
      detail: { vatDocumentIds: [purchaseId] } });
    const r = await act(w, inv, "create-purchase", { ...cat,
      confirmNotDuplicate: true });
    expect(r.status, r.text).toBe(200);
    expect(r.body.matchStatus).toBe("created");
    const a = await asUser(w.ctx, w.s, w.s.owner)("GET",
      "/v1/audit-events?limit=10");
    expect(a.body.items.find((e: { action: string }) =>
      e.action === "einvoice.purchase-created").data)
      .toMatchObject({ duplicateConfirmed: true });
    const d = await w.hr("GET", `/v1/vat/documents/${r.body.vatDocumentId}`);
    expect(d.body).toMatchObject({ direction: "purchase", claimedVat: null,
      source: "einvoice-received", sourceRef: inv, documentNumber: "SUP-9",
      net: "100.00", vat: "5.00", counterpartyName: "Supplier LLC" });
    const again = await act(w, inv, "create-purchase",
      { categoryId: w.v.categories.stdPurchases });
    expect(again.body.error.code).toBe("ALREADY_MATCHED");
    expect((await act(w, inv, "unmatch")).body.error.code)
      .toBe("NOT_MATCHED");
    const path = `/v1/vat/documents/${r.body.vatDocumentId}`;
    expect((await w.hr("PATCH", path, { net: "1.00", vat: "0.05" })).body
      .error.code).toBe("VAT_DOCUMENT_LINKED");
    const v = await w.hr("POST", `${path}/void`, { note: "wrong supplier" });
    expect(v.status, v.text).toBe(200);
    const g = await w.hr("GET", `/v1/einvoices/${inv}`);
    expect(g.body).toMatchObject({ matchStatus: "unmatched",
      vatDocumentId: null });
  });

  it("same_invoice_under_two_message_ids_is_one_purchase", async () => {
    const { w } = await world("em5", { number: "SUP-7" });
    w.fake.deliver(ME, { messageId: "m-dup", receivedAt: "x",
      payload: canonical(OWN, { number: "SUP-7" }) });
    await w.sync();
    const items = (await w.hr("GET", "/v1/einvoices?direction=inbound"))
      .body.items;
    expect(items).toHaveLength(2);
    const cat = { categoryId: w.v.categories.stdPurchases,
      confirmNotDuplicate: true };
    expect((await act(w, items[0].id, "create-purchase", cat)).status)
      .toBe(200);
    const dup = await act(w, items[1].id, "create-purchase", cat);
    expect(dup.body.error.code).toBe("VAT_DOCUMENT_DUPLICATE");
  });

  it("expense import and the supplier's e-invoice: refused (I2)",
    async () => {
      const ctx = await makeApp({ start: "2026-11-26T08:00:00.000Z" });
      const s = await seedCompany(ctx, "emi2");
      const v = await seedVatWithClaim(ctx, s);
      const w = { hr: asUser(ctx, s, s.hr),
        fake: ctx.deps.einvoiceProvider as FakeEInvoiceProvider,
        sync: () => asUser(ctx, s, s.hr)("POST", "/v1/einvoices/sync") };
      await w.hr("POST", "/v1/vat/documents/import-expenses",
        { from: "2026-10-01", to: "2026-10-31" });
      w.fake.deliver(ME, { messageId: "m-cafe", receivedAt: "x",
        payload: canonical(OWN, { number: "CAFE-77",
          issueDate: "2026-10-15", transactionDate: "2026-10-15",
          supplier: { name: "Cafe", trn: "100000000000011",
            tradeLicenceNumber: null, address: ADDRESS } }) });
      await w.sync();
      const inv = (await w.hr("GET", "/v1/einvoices?direction=inbound"))
        .body.items[0].id;
      const r = await w.hr("POST", `/v1/einvoices/${inv}/create-purchase`,
        { categoryId: v.categories.stdPurchases });
      expect(r.body.error.code).toBe("POSSIBLE_DUPLICATE_PURCHASE");
      const docs = await w.hr("GET", "/v1/vat/documents?direction=purchase");
      expect(docs.body.items).toHaveLength(1);
    });

  it("create_purchase_in_filed_period_409", async () => {
    const { w } = await world("em6", { number: "SUP-Q3",
      issueDate: "2026-08-15", transactionDate: "2026-08-15" });
    const ret = await w.hr("POST", "/v1/vat/returns",
      { periodStart: "2026-07-01" });
    await w.hr("PUT", `/v1/vat/returns/${ret.body.id}/inputs`, ALL_NONE);
    const f = await asUser(w.ctx, w.s, w.s.owner)("POST",
      `/v1/vat/returns/${ret.body.id}/mark-filed`, { filedOn: "2026-10-20",
        ftaReference: "R", checklistConfirmed: true });
    expect(f.status, f.text).toBe(200);
    const inv = (await w.hr("GET", "/v1/einvoices?direction=inbound")).body
      .items[0].id;
    const r = await act(w, inv, "create-purchase",
      { categoryId: w.v.categories.stdPurchases });
    expect(r.body.error.code).toBe("PERIOD_FILED");
    const g = await w.hr("GET", `/v1/einvoices/${inv}`);
    expect(g.body.matchStatus).not.toBe("created");
  });

  it("outbound_not_matchable", async () => {
    const w = await einvWorld("em7");
    const c = await w.create();
    expect((await act(w, c.body.id, "unmatch")).body.error.code)
      .toBe("EINVOICE_NOT_INBOUND");
    const s = await w.hr("GET", `/v1/einvoices/${c.body.id}` +
      "/match-suggestions");
    expect(s.status).toBe(422);
  });

  it("match_roles", async () => {
    const w = await einvWorld("em8");
    for (const u of [w.s.manager, w.s.employee]) {
      for (const id of ["getEinvoiceMatchSuggestions", "matchEinvoice",
        "unmatchEinvoice", "createPurchaseFromEinvoice"]) {
        const d = routeById(id);
        const r = await asUser(w.ctx, w.s, u)(d.method, d.path.replace(
          "{id}", "00000000-0000-4000-8000-0000000000ff"),
        d.method === "GET" ? undefined : {});
        expect(r.status, id).toBe(403);
      }
    }
  });
});
