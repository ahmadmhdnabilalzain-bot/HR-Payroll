import { cpSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { MIGRATIONS_DIR, migrate } from "../src/db/migrate";
import { ADMIN_URL, closeAll, emptySchema, freshPgPair }
  from "./helpers/pg-env";
import { fullBody, giveApprove } from "./helpers/requisition-fixtures";
import { seedBare } from "./helpers/seed-rows";
import { seedCompany } from "./helpers/seed";
import { addMember } from "./helpers/seed-hr";
import { COMPANY_A, USER_A } from "./helpers/test-db";
import { call, makeApp } from "./helpers/test-app";

const AT = "2026-01-05T08:00:00Z";
const ids = (n: number) => `00000000-0000-4000-8000-00000000a1${n}0`;

/** Every migration numbered below `limit`, applied as the owner role. */
async function migrateBelow(owner: Parameters<typeof migrate>[0],
  limit: number) {
  const pre = mkdtempSync(join(tmpdir(), "reqmig-"));
  for (const f of readdirSync(MIGRATIONS_DIR)) {
    if (parseInt(f, 10) < limit) cpSync(join(MIGRATIONS_DIR, f),
      join(pre, f));
  }
  await migrate(owner, pre);
  rmSync(pre, { recursive: true, force: true });
}

describe.skipIf(!ADMIN_URL)("requisition extras on real PostgreSQL", () => {
  afterAll(closeAll);

  it("2125 and 2126 backfill rows written before them, NULL-safe",
    async () => {
      const { owner, admin } = await emptySchema();
      await migrateBelow(owner, 2125);
      await seedBare(admin, { companyId: COMPANY_A, userId: USER_A,
        tag: "a" });
      const row = (n: number, status: string, by: string | null) =>
        admin.query(
          `INSERT INTO requisitions (id, company_id, title, headcount,
             status, requested_by, decided_by, decided_at, created_at)
           VALUES ($1, $2, 'Old', 1, $3, $4, $5, $6, $7)`,
          [ids(n), COMPANY_A, status, USER_A, by,
            by === null ? null : AT, AT]);
      await row(1, "open", USER_A);
      await row(2, "pending-approval", null);
      await row(3, "open", null);
      await migrate(owner, MIGRATIONS_DIR);
      const rows = await admin.query<{ id: string; chain: string;
        signs: { seat: string; by: string }[]; pkg_basic_fils: unknown;
        must_have: unknown[]; years_min: unknown }>(
        "SELECT * FROM requisitions ORDER BY id");
      expect(rows.map((r) => r.chain)).toEqual(Array(3).fill("hr-only"));
      expect(rows[0]!.signs).toMatchObject([{ seat: "hr", by: USER_A }]);
      expect(rows[1]!.signs).toEqual([]);
      expect(rows[2]!.signs).toEqual([]);
      for (const r of rows) {
        expect(r.pkg_basic_fils).toBeNull();
        expect(r.years_min).toBeNull();
        expect(r.must_have).toEqual([]);
      }
    });

  it("the table refuses a half package, zero basic and bad years",
    async () => {
      const { db, admin } = await freshPgPair(4);
      const ctx = await makeApp({ db });
      const s = await seedCompany(ctx, "reqchk");
      const r = await call(ctx.app, s.hr.token, s.companyId, "POST",
        "/v1/requisitions", { title: "Ops", headcount: 1 });
      const bad = (set: string) => admin.query(
        `UPDATE requisitions SET ${set} WHERE id = $1`, [r.body.id]);
      await expect(bad("pkg_basic_fils = 100")).rejects.toThrow();
      await expect(bad("pkg_basic_fils = 0, pkg_housing_fils = 0, " +
        "pkg_transport_fils = 0, pkg_other_fils = 0")).rejects.toThrow();
      await expect(bad("years_min = 41")).rejects.toThrow();
      await expect(bad("chain = 'gm-only'")).rejects.toThrow();
      await bad("pkg_basic_fils = 600000, pkg_housing_fils = 0, " +
        "pkg_transport_fils = 0, pkg_other_fils = 0");
    });

  it("two last-step signs at once: one opens it, one is refused",
    async () => {
      const { db, admin } = await freshPgPair(6);
      const ctx = await makeApp({ db });
      const s = await seedCompany(ctx, "reqrace");
      const hr2 = await addMember(ctx, s, "hr2.race@example.com", "hr");
      const fin = await addMember(ctx, s, "fin.race@example.com", "hr");
      await giveApprove(admin, s, fin.userId, "0002");
      const by = (u: { token: string }, p: string, b?: unknown) =>
        call(ctx.app, u.token, s.companyId, "POST", p, b);
      const r = await by(s.hr, "/v1/requisitions",
        fullBody("hr-finance-gm"));
      const dec = `/v1/requisitions/${r.body.id}/decision`;
      expect((await by(hr2, dec, { approve: true })).status).toBe(200);
      expect((await by(fin, dec, { approve: true })).status).toBe(200);
      const owner2 = await addMember(ctx, s, "own2.race@example.com",
        "owner");
      const out = await Promise.all([s.owner, owner2].map((u) =>
        by(u, dec, { approve: true })));
      const got = out.map((x) => x.status).sort();
      expect(got, JSON.stringify(out.map((x) => x.text)))
        .toEqual([200, 409]);
      const rows = await admin.query<{ signs: unknown[]; status: string }>(
        "SELECT signs, status FROM requisitions WHERE id = $1",
        [r.body.id]);
      expect(rows[0]!.status).toBe("open");
      expect(rows[0]!.signs).toHaveLength(3);
    });
});
