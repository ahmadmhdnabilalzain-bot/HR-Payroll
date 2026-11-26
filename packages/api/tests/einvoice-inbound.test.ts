import { routeById } from "@payroll/contract";
import { describe, expect, it } from "vitest";
import { canonical, einvWorld } from "./helpers/einv";
import { asUser } from "./helpers/seed-vat";

const ME = { scheme: "0235", id: "1000000000" };
const OWN_TRN = "100000000000003";
const msg = (id: string, payload: unknown) => ({ messageId: id,
  receivedAt: "2026-11-25T08:00:00.000Z", payload });

describe("inbound e-invoices", () => {
  it("inbound_received_unmatched", async () => {
    const w = await einvWorld("ei1");
    w.fake.deliver(ME, msg("m-1", canonical(OWN_TRN)));
    const r = await w.sync();
    expect(r.status, r.text).toBe(200);
    expect(r.body).toEqual({ received: 1, duplicates: 0, unreadable: 0,
      foreign: 0, statusUpdates: 0 });
    const list = await w.hr("GET", "/v1/einvoices?direction=inbound");
    expect(list.body.items).toHaveLength(1);
    expect(list.body.items[0]).toMatchObject({ status: "received",
      matchStatus: "unmatched", providerMessageId: "m-1",
      number: "SUP-1", vatDocumentId: null,
      totals: { gross: "105.00" } });
  });

  it("inbound_duplicate_stored_once (Review Focus 2)", async () => {
    const w = await einvWorld("ei2");
    w.fake.deliverTwice(ME, msg("m-1", canonical(OWN_TRN)));
    const r = await w.sync();
    expect(r.body).toMatchObject({ received: 1, duplicates: 1 });
    w.fake.deliver(ME, msg("m-1", canonical(OWN_TRN)));
    const again = await w.sync();
    expect(again.body).toMatchObject({ received: 0, duplicates: 1 });
    const rows = await w.ctx.deps.db.query("SELECT 1 FROM einvoices " +
      "WHERE company_id = $1 AND direction = 'inbound'", [w.s.companyId]);
    expect(rows).toHaveLength(1);
  });

  it("inbound_other_company_not_stored", async () => {
    const a = await einvWorld("ei3");
    a.fake.deliver(ME, msg("m-a", canonical(OWN_TRN)));
    const b = await einvWorld("ei3b", { profile: {
      trn: "300000000000007" } });
    const meB = { scheme: "0235", id: "3000000000" };
    b.fake.deliver(ME, msg("m-a", canonical(OWN_TRN)));
    b.fake.deliver(meB, msg("m-x", canonical(OWN_TRN)));
    const r = await b.sync();
    expect(r.body).toMatchObject({ received: 0, foreign: 1 });
    const rows = await b.ctx.deps.db.query("SELECT 1 FROM einvoices " +
      "WHERE company_id = $1", [b.s.companyId]);
    expect(rows).toHaveLength(0);
  });

  it("inbound_unreadable_kept_without_payload", async () => {
    const w = await einvWorld("ei4");
    const { lines: _l, ...bad } = canonical(OWN_TRN, {
      number: "SECRET-NUMBER-77" });
    w.fake.deliver(ME, msg("m-bad", bad));
    w.fake.deliver(ME, msg("m-null", null));
    const r = await w.sync();
    expect(r.body).toMatchObject({ received: 0, unreadable: 2 });
    const rows = await w.ctx.deps.db.query<Record<string, unknown>>(
      "SELECT * FROM einvoices WHERE company_id = $1", [w.s.companyId]);
    expect(rows).toHaveLength(2);
    const text = JSON.stringify(rows, (_k, v) =>
      typeof v === "bigint" ? String(v) : v);
    expect(text).not.toContain("SECRET-NUMBER-77");
    expect(text).not.toContain("Supplier LLC");
    expect(rows.every((x) => x.status === "unreadable" &&
      Array.isArray(x.raw_errors))).toBe(true);
    const list = await w.hr("GET", "/v1/einvoices?status=unreadable");
    expect(list.status, list.text).toBe(200);
    expect(list.body.items).toHaveLength(2);
  });

  it("one_poison_message_does_not_block_the_cursor", async () => {
    const w = await einvWorld("ei4b");
    const cyclic: Record<string, unknown> = {};
    cyclic.self = cyclic;
    w.fake.deliver(ME, msg("m-poison", cyclic));
    w.fake.deliver(ME, msg("m-ok", canonical(OWN_TRN)));
    const r = await w.sync();
    expect(r.body).toMatchObject({ received: 1, unreadable: 1 });
    expect((await w.sync()).body).toMatchObject({ received: 0,
      duplicates: 0 });
  });

  it("a NUL or control character is unreadable, not a stuck cursor",
    async () => {
      const w = await einvWorld("ei4c");
      w.fake.deliver(ME, msg("m-nul", canonical(OWN_TRN, {
        number: "SUP\u0000-1" })));
      w.fake.deliver(ME, msg("m-bidi\u0000", canonical(OWN_TRN)));
      w.fake.deliver(ME, msg("m-ok", canonical(OWN_TRN, {
        number: "SUP-2" })));
      const r = await w.sync();
      expect(r.status, r.text).toBe(200);
      expect(r.body).toMatchObject({ received: 1, unreadable: 2 });
      expect((await w.sync()).body).toMatchObject({ received: 0,
        unreadable: 0, duplicates: 0 });
    });

  it("tax_group_member_receives_on_its_own_tin", async () => {
    const w = await einvWorld("ei4d", { profile: { taxGroupMember: true,
      einvoicingTin: "1000000001" } });
    w.fake.deliver({ scheme: "0235", id: "1000000001" },
      msg("m-g", canonical(OWN_TRN)));
    const r = await w.sync();
    expect(r.body).toMatchObject({ received: 1, foreign: 0 });
  });

  it("a bad cursor is not stored; a sync takes at most 200 (M5)",
    async () => {
      const w = await einvWorld("ei-m5");
      for (let i = 0; i < 205; i++) {
        w.fake.deliver(ME, msg(`m-${i}`, canonical(OWN_TRN,
          { number: `N-${i}` })));
      }
      const a = await w.sync();
      expect(a.status, a.text).toBe(200);
      expect(a.body.received).toBe(200);
      const b = await w.sync();
      expect(b.body.received).toBe(5);
      w.fake.cursorOverride = "bad\u0000cursor";
      w.fake.deliver(ME, msg("m-last", canonical(OWN_TRN,
        { number: "N-last" })));
      const c = await w.sync();
      expect(c.status, c.text).toBe(200);
      const [row] = await w.ctx.deps.db.query<{ cursor: string }>(
        "SELECT cursor FROM einvoice_cursor WHERE company_id = $1",
        [w.s.companyId]);
      expect(row?.cursor).toBe("205");
    });

  it("inbound_html_is_data", async () => {
    const w = await einvWorld("ei5");
    w.fake.deliver(ME, msg("m-h", canonical(OWN_TRN, { supplier: {
      name: "<script>x</script>", trn: "100000000000029",
      tradeLicenceNumber: null, address: { line1: "1", city: "Dubai",
        emirate: "DU", country: "AE" } } })));
    await w.sync();
    const r = await w.hr("GET", "/v1/einvoices?direction=inbound");
    expect(r.headers.get("content-type")).toContain("application/json");
    expect(r.body.items[0].supplier.name).toBe("<script>x</script>");
  });

  it("status_refresh_counts_updates", async () => {
    const w = await einvWorld("ei6");
    const c = await w.create();
    await w.send(c.body.id, "a");
    w.fake.reported = true;
    const r = await w.sync();
    expect(r.body.statusUpdates).toBe(1);
    const g = await w.hr("GET", `/v1/einvoices/${c.body.id}`);
    expect(g.body.taxDataReported).toBe(true);
  });

  it("overdue_feeds_exposure", async () => {
    const w = await einvWorld("ei7", { start: "2027-08-01T08:00:00.000Z" });
    const c = await w.create({ transactionDate: "2027-07-01",
      issueDate: "2027-07-01" });
    expect(c.body.issueBy < "2027-08-01").toBe(true);
    const r = await w.hr("GET", "/v1/einvoicing/readiness");
    expect(r.body.exposure.missingDocuments).toMatchObject({
      status: "computed", amount: "100.00" });
    expect(r.body.warnings).toContain("COUNTS_ONLY_PRODUCT_INVOICES");
  });

  it("audit_counts_only", async () => {
    const w = await einvWorld("ei8");
    w.fake.deliver(ME, msg("m-1", canonical(OWN_TRN)));
    await w.sync();
    const r = await asUser(w.ctx, w.s, w.s.owner)("GET",
      "/v1/audit-events?limit=10");
    const ev = r.body.items.find((e: { action: string }) =>
      e.action === "einvoice.received");
    expect(ev.data).toEqual({ received: 1, duplicates: 0, unreadable: 0 });
  });

  it("einvoice_roles", async () => {
    const w = await einvWorld("ei9");
    for (const u of [w.s.manager, w.s.employee]) {
      for (const id of ["listEinvoices", "createOutboundEinvoice",
        "getEinvoice", "sendEinvoice", "syncEinvoices"]) {
        const d = routeById(id);
        const r = await asUser(w.ctx, w.s, u)(d.method, d.path.replace(
          "{id}", "00000000-0000-4000-8000-0000000000ff"),
        d.method === "GET" ? undefined : {}, { "idempotency-key": "k" });
        expect(r.status, id).toBe(403);
      }
    }
  });
});
