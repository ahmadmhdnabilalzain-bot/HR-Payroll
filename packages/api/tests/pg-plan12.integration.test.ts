import { afterAll, describe, expect, it } from "vitest";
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
