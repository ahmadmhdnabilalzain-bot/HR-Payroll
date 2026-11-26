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
      foreign: 0, statusUpdates: 0, problems: [] });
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

  it("a non-object element is unreadable with a hash id (N4, N11)",
    async () => {
      const w = await einvWorld("ei-n4");
      for (const x of [null, 42, "str", [1], true,
        { messageId: { a: 1 }, payload: {} },
        { messageId: { b: 2 }, payload: {} }]) {
        w.fake.deliver(ME, x as never);
      }
      w.fake.deliver(ME, msg("m-ok", canonical(OWN_TRN)));
      const r = await w.sync();
      expect(r.status, r.text).toBe(200);
      expect(r.body).toMatchObject({ received: 1, unreadable: 7,
        duplicates: 0 });
      const rows = await w.ctx.deps.db.query<{ id: string }>(
        `SELECT provider_message_id AS id FROM einvoices
         WHERE company_id = $1 AND status = 'unreadable'`,
        [w.s.companyId]);
      const ids = rows.map((x) => x.id);
      expect(new Set(ids).size).toBe(7);
      for (const id of ids) expect(id).toMatch(/^invalid-id:[0-9a-f]{64}$/);
      expect((await w.sync()).body).toMatchObject({ received: 0,
        unreadable: 0, duplicates: 0 });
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

  it("received lines are checked and shown; never a stuck sync (M6)",
    async () => {
      const w = await einvWorld("ei-m6");
      const line = { description: "x", quantity: "1", unitPrice: "100.00",
        net: "100.00", treatment: "zero-rated", vat: "0.00" };
      w.fake.deliver(ME, msg("m-mixed", canonical(OWN_TRN, { lines: [
        { ...line, treatment: "standard", vat: "5.00" },
        { ...line, net: "99.00" }],
      totals: { net: "199.00", vat: "5.00", gross: "204.00" } })));
      w.fake.deliver(ME, msg("m-old", canonical(OWN_TRN, { number: "OLD",
        issueDate: "2010-01-01", transactionDate: "2010-01-01" })));
      const r = await w.sync();
      expect(r.body).toMatchObject({ received: 2, unreadable: 0 });
      const items = (await w.hr("GET", "/v1/einvoices?direction=inbound"))
        .body.items;
      const mixed = items.find((x: { number: string }) =>
        x.number === "SUP-1");
      expect(mixed.lineProblems).toEqual(["LINE_NET_MISMATCH:1",
        "LINE_TREATMENT_MISMATCH:1"]);
      const old = items.find((x: { number: string }) => x.number === "OLD");
      expect(old.lineProblems).toEqual(["LINE_CHECK_NOT_POSSIBLE"]);
      const cp = await w.hr("POST",
        `/v1/einvoices/${mixed.id}/create-purchase`,
        { categoryId: w.v.categories.stdPurchases,
          confirmNotDuplicate: true });
      expect(cp.status).toBe(422);
      expect(cp.body.error.detail.problems).toContain(
        "LINE_TREATMENT_MISMATCH");
    });

  for (const bad of [null, "x", { a: 1 }]) {
    it(`messages ${JSON.stringify(bad)} stores nothing, cursor kept (N3)`,
      async () => {
        const w = await einvWorld(`ei-n3-${String(bad).length}`);
        for (let i = 0; i < 3; i++) {
          w.fake.deliver(ME, msg(`m-${i}`, canonical(OWN_TRN,
            { number: `N-${i}` })));
        }
        w.fake.messagesOverride = bad;
        const r = await w.sync();
        expect(r.status, r.text).toBe(200);
        expect(r.body).toMatchObject({ received: 0,
          problems: ["PROVIDER_RESPONSE_INVALID"] });
        const [row] = await w.ctx.deps.db.query(
          "SELECT cursor FROM einvoice_cursor WHERE company_id = $1",
          [w.s.companyId]);
        expect(row).toBeUndefined();
        w.fake.messagesOverride = undefined;
        expect((await w.sync()).body).toMatchObject({ received: 3,
          problems: [] });
      });
  }

  it("a rejected cursor is a visible SYNC_STALLED (N5)", async () => {
    const w = await einvWorld("ei-n5a");
    for (let i = 0; i < 2; i++) {
      w.fake.deliver(ME, msg(`m-${i}`, canonical(OWN_TRN,
        { number: `N-${i}` })));
    }
    w.fake.cursorOverride = "x".repeat(501);
    const r = await w.sync();
    expect(r.body).toMatchObject({ received: 2,
      problems: ["SYNC_STALLED"] });
    const ready = await w.hr("GET", "/v1/einvoicing/readiness");
    expect(ready.body.warnings).toContain("INBOUND_SYNC_STALLED");
    const log = await asUser(w.ctx, w.s, w.s.owner)("GET",
      "/v1/audit-events?limit=10");
    const ev = log.body.items.find((e: { action: string }) =>
      e.action === "einvoice.received");
    expect(ev.data).toMatchObject({ syncProblems: ["SYNC_STALLED"] });
    w.fake.cursorOverride = undefined;
    expect((await w.sync()).body).toMatchObject({ duplicates: 2,
      problems: [] });
    const after = await w.hr("GET", "/v1/einvoicing/readiness");
    expect(after.body.warnings).not.toContain("INBOUND_SYNC_STALLED");
  });

  it("more than the cap is a visible SYNC_STALLED (N5)", async () => {
    const w = await einvWorld("ei-n5b");
    w.fake.messagesOverride = Array.from({ length: 201 }, (_x, i) =>
      msg(`m-${i}`, canonical(OWN_TRN, { number: `N-${i}` })));
    const r = await w.sync();
    expect(r.body).toMatchObject({ received: 200,
      problems: ["SYNC_STALLED"] });
    const ready = await w.hr("GET", "/v1/einvoicing/readiness");
    expect(ready.body.warnings).toContain("INBOUND_SYNC_STALLED");
  }, 120_000);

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

  for (const bad of ["maybe", {}, { taxDataReported: "yes" }, null]) {
    it(`status ${JSON.stringify(bad)} keeps the state, with a finding (N6)`,
      async () => {
        const w = await einvWorld(`ei-n6-${JSON.stringify(bad).length}`);
        const c = await w.create();
        await w.send(c.body.id, "a");
        w.fake.statusOverride = bad;
        const r = await w.sync();
        expect(r.body).toMatchObject({ statusUpdates: 0,
          problems: ["PROVIDER_STATUS_INVALID"] });
        const g = await w.hr("GET", `/v1/einvoices/${c.body.id}`);
        expect(g.body.taxDataReported).toBeNull();
        w.fake.statusOverride = undefined;
        w.fake.reported = true;
        expect((await w.sync()).body).toMatchObject({ statusUpdates: 1,
          problems: [] });
      });
  }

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
