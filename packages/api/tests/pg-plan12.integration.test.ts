import { afterAll, describe, expect, it } from "vitest";
import type { FakeEInvoiceProvider } from
  "../src/einvoicing/fake-provider";
import { canonical, draft } from "./helpers/einv";
import { ADMIN_URL, closeAll, freshPgPair } from "./helpers/pg-env";
import { seedCompany } from "./helpers/seed";
import { asUser, seedVat, seedVatWithClaim } from "./helpers/seed-vat";
import { makeApp } from "./helpers/test-app";
import { sale } from "./helpers/vat-docs";

const NOV = "2026-11-26T08:00:00.000Z";
const statuses = (rs: { status: number }[]) =>
  rs.map((r) => r.status).sort((a, b) => a - b);

/**
 * Plan 12 races that pglite cannot show (it runs one transaction at a
 * time): real PostgreSQL, non-superuser runtime role.
 */
describe.skipIf(!ADMIN_URL)("Plan 12 on real PostgreSQL", () => {
  afterAll(closeAll);

  it("three expense imports at once make one document", async () => {
    const { db, admin } = await freshPgPair();
    const ctx = await makeApp({ db, start: NOV });
    const s = await seedCompany(ctx, "pgimp");
    await seedVatWithClaim(ctx, s);
    const hr = asUser(ctx, s, s.hr);
    const rs = await Promise.all([1, 2, 3].map(() => hr("POST",
      "/v1/vat/documents/import-expenses", { from: "2026-10-01",
        to: "2026-10-31" })));
    expect(statuses(rs), rs.map((r) => r.text).join()).toEqual(
      [200, 200, 200]);
    expect(rs.map((r) => r.body.created).sort()).toEqual([0, 0, 1]);
    const rows = await admin.query(
      "SELECT 1 FROM vat_documents WHERE company_id = $1", [s.companyId]);
    expect(rows).toHaveLength(1);
  });

  it("marking filed while a document is added: one of them wins",
    async () => {
      const { db, admin } = await freshPgPair();
      const ctx = await makeApp({ db, start: NOV });
      const s = await seedCompany(ctx, "pgfile");
      const v = await seedVat(ctx, s);
      const hr = asUser(ctx, s, s.hr);
      await hr("POST", "/v1/vat/documents", sale(v.categories.stdSales));
      for (let round = 0; round < 3; round++) {
        const c = await hr("POST", "/v1/vat/returns",
          { periodStart: "2026-07-01" });
        const none = { kind: "none" };
        await hr("PUT", `/v1/vat/returns/${c.body.id}/inputs`, { box2: none,
          box6: none, box7: none, adjustments: {}, refundRequested: false });
        const [f, d] = await Promise.all([
          asUser(ctx, s, s.owner)("POST",
            `/v1/vat/returns/${c.body.id}/mark-filed`, { filedOn:
              "2026-10-20", ftaReference: "R", checklistConfirmed: true }),
          hr("POST", "/v1/vat/documents", sale(v.categories.stdSales,
            { documentNumber: `R-${round}`, issueDate: "2026-09-01" }))]);
        const filed = f.status === 200;
        expect([f.status, d.status], `${f.text} ${d.text}`).toEqual(
          filed ? [200, 409] : [409, 201]);
        if (filed) {
          expect(d.body.error.code).toBe("PERIOD_FILED");
          const [n] = await admin.query<{ n: bigint }>(
            `SELECT count(*) AS n FROM vat_documents WHERE company_id = $1
             AND tax_date BETWEEN '2026-07-01' AND '2026-09-30'`,
            [s.companyId]);
          expect(Number(n!.n)).toBe(c.body.documentCount);
          return;
        }
        expect(f.body.error.code).toBe("RETURN_STALE");
      }
    });

  it("one send key twice at once makes one provider call", async () => {
    const { db } = await freshPgPair();
    const ctx = await makeApp({ db, start: NOV });
    const s = await seedCompany(ctx, "pgsend");
    const v = await seedVat(ctx, s);
    const fake = ctx.deps.einvoiceProvider as FakeEInvoiceProvider;
    const hr = asUser(ctx, s, s.hr);
    const c = await hr("POST", "/v1/einvoices", draft(v.categories.stdSales));
    const rs = await Promise.all([1, 2, 3].map(() => hr("POST",
      `/v1/einvoices/${c.body.id}/send`, undefined,
      { "idempotency-key": "same" })));
    expect(statuses(rs), rs.map((r) => r.text).join()).toEqual(
      [200, 200, 200]);
    expect(fake.sent).toHaveLength(1);
    // jsonb may reorder keys: the bodies are equal as values.
    expect(rs[1]!.body).toEqual(rs[0]!.body);
    expect(rs[2]!.body).toEqual(rs[0]!.body);
  });

  it("two syncs at once store a delivered invoice once", async () => {
    const { db, admin } = await freshPgPair();
    const ctx = await makeApp({ db, start: NOV });
    const s = await seedCompany(ctx, "pgsync");
    await seedVat(ctx, s);
    const fake = ctx.deps.einvoiceProvider as FakeEInvoiceProvider;
    fake.deliverTwice({ scheme: "0235", id: "1000000000" }, {
      messageId: "m-1", receivedAt: NOV,
      payload: canonical("100000000000003") });
    const hr = asUser(ctx, s, s.hr);
    const rs = await Promise.all([1, 2].map(() =>
      hr("POST", "/v1/einvoices/sync")));
    expect(statuses(rs), rs.map((r) => r.text).join()).toEqual([200, 200]);
    const rows = await admin.query("SELECT 1 FROM einvoices WHERE " +
      "company_id = $1 AND direction = 'inbound'", [s.companyId]);
    expect(rows).toHaveLength(1);
  });

  for (const [name, bad] of [
    ["year 0", canonical("100000000000003", { issueDate: "0000-01-01" })],
    ["lone surrogate", canonical("100000000000003", { supplier: {
      name: "S \ud800 LLC", trn: "100000000000029",
      tradeLicenceNumber: null, address: { line1: "1", city: "Dubai",
        emirate: "DU", country: "AE" } } })],
  ] as const) {
    it(`a bad message (${name}) then a good one: cursor moves (C1)`,
      async () => {
        const { db, admin } = await freshPgPair();
        const ctx = await makeApp({ db, start: NOV });
        const s = await seedCompany(ctx, `pgbad${name.length}`);
        await seedVat(ctx, s);
        const fake = ctx.deps.einvoiceProvider as FakeEInvoiceProvider;
        const me = { scheme: "0235", id: "1000000000" };
        fake.deliver(me, { messageId: "m-bad", receivedAt: NOV,
          payload: bad });
        fake.deliver(me, { messageId: "m-ok", receivedAt: NOV,
          payload: canonical("100000000000003", { number: "OK-1" }) });
        const hr = asUser(ctx, s, s.hr);
        const r1 = await hr("POST", "/v1/einvoices/sync");
        expect(r1.status, r1.text).toBe(200);
        expect(r1.body).toMatchObject({ received: 1, unreadable: 1 });
        const r2 = await hr("POST", "/v1/einvoices/sync");
        expect(r2.body).toMatchObject({ received: 0, unreadable: 0 });
        const rows = await admin.query<{ status: string }>(
          "SELECT status FROM einvoices WHERE company_id = $1 ORDER BY " +
          "status", [s.companyId]);
        expect(rows.map((r) => r.status)).toEqual(["received",
          "unreadable"]);
      });
  }

  it("one sale number posted twice at once: 201 and 409", async () => {
    const { db } = await freshPgPair();
    const ctx = await makeApp({ db, start: NOV });
    const s = await seedCompany(ctx, "pgdup");
    const v = await seedVat(ctx, s);
    const hr = asUser(ctx, s, s.hr);
    const rs = await Promise.all([1, 2].map(() => hr("POST",
      "/v1/vat/documents", sale(v.categories.stdSales))));
    expect(statuses(rs)).toEqual([201, 409]);
  });
});
