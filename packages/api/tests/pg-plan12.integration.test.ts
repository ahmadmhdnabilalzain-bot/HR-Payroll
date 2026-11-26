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
