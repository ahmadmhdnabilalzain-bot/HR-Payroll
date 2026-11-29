import { afterAll, describe, expect, it } from "vitest";
import { listCompanyIds } from "../src/db/company-ids";
import { withTenant } from "../src/db/tenant";
import { ADMIN_URL, closeAll, freshPgPair } from "./helpers/pg-env";
import { COMPANY_A, COMPANY_B, seedTwoCompanies, USER_A }
  from "./helpers/test-db";

const FUTURE = "2100-01-01T00:00:00.000Z";
const NO_TENANT = { companyId: null, userId: null };

describe.skipIf(!ADMIN_URL)("purge functions trust the database clock",
  () => {
    afterAll(closeAll);

    it("a time in the future moves no live session and no counter",
      async () => {
        const { db, admin } = await freshPgPair(2);
        await seedTwoCompanies(admin);
        await admin.query(
          `INSERT INTO sessions (token_hash, user_id, mfa, expires_at,
             created_at, auth_method) VALUES
             ($1, $2, false, now() + interval '1 hour', now(), 'password'),
             ($3, $2, false, now() - interval '1 hour', now() - interval
               '9 hours', 'password')`,
          ["a".repeat(64), USER_A, "b".repeat(64)]);
        await admin.query(
          `INSERT INTO throttle_counters (kind, key, start_ms, span_ms, n,
             max_n, until_ms) VALUES ('addr', 'live', $1, 60000, 1, 10, 0)`,
          [String(Date.now())]);
        const [r] = await withTenant(db, NO_TENANT, (tx) =>
          tx.query<{ counters: number; sessions: number }>(
            "SELECT * FROM purge_throttle($1, $2)",
            [Date.parse(FUTURE), FUTURE]));
        expect(r).toEqual({ counters: 0, sessions: 1 });
        const live = await admin.query("SELECT 1 FROM sessions");
        expect(live.length).toBe(1);
        const archived = await admin.query("SELECT 1 FROM sessions_archive");
        expect(archived.length).toBe(1);
      });

    it("a future cutoff moves nothing newer than the retention",
      async () => {
        const { db, admin } = await freshPgPair(2);
        await seedTwoCompanies(admin);
        const emp = await admin.query<{ employee_id: string }>(
          `SELECT employee_id FROM wfh_activity_minutes
           WHERE company_id = $1`, [COMPANY_A]);
        await admin.query(
          `INSERT INTO wfh_activity_minutes (company_id, employee_id,
             attendance_id, at, active)
           SELECT company_id, employee_id, attendance_id, now(), true
           FROM wfh_activity_minutes WHERE company_id = $1`, [COMPANY_A]);
        expect(emp.length).toBe(1);
        const [r] = await withTenant(db, { companyId: COMPANY_A,
          userId: null }, (tx) => tx.query<{ activity: number }>(
          "SELECT * FROM archive_wfh_data(NULL, $1, 'retention')",
          [FUTURE]));
        // The seeded row is old; the one made just now stays.
        expect(r?.activity).toBe(1);
        const left = await admin.query<{ company_id: string }>(
          "SELECT company_id FROM wfh_activity_minutes");
        expect(left.map((x) => x.company_id).sort())
          .toEqual([COMPANY_A, COMPANY_B].sort());
        await expect(withTenant(db, NO_TENANT, (tx) => tx.query(
          "SELECT * FROM archive_wfh_data(NULL, $1, 'retention')",
          [FUTURE]))).rejects.toThrow(/needs a company/);
        await expect(withTenant(db, { companyId: COMPANY_A, userId: null },
          (tx) => tx.query(
            "SELECT * FROM archive_wfh_data(NULL, NULL, 'withdrawal')")))
          .rejects.toThrow(/unknown reason/);
      });

    it("the runtime role lists every company without a bypass login",
      async () => {
        const { db, admin } = await freshPgPair(2);
        await seedTwoCompanies(admin);
        expect((await listCompanyIds(db)).sort())
          .toEqual([COMPANY_A, COMPANY_B].sort());
        // Inside a company's own transaction the company stays set.
        const after = await withTenant(db, { companyId: COMPANY_A,
          userId: null }, async (tx) => {
          await tx.query("SELECT list_company_ids()");
          return tx.query<{ c: string }>(
            "SELECT current_setting('app.company_id') AS c");
        });
        expect(after[0]?.c).toBe(COMPANY_A);
      });
  });
