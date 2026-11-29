import {
  cpSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { Db } from "../src/db/db";
import { MIGRATIONS_DIR, migrate } from "../src/db/migrate";
import { openPglite } from "../src/db/pglite";

const C = "00000000-0000-4000-8000-0000000018c1";
const U = "00000000-0000-4000-8000-0000000018b1";
const E = "00000000-0000-4000-8000-0000000018e1";
const AT = "2026-03-01T08:00:00.000Z";

/** Every migration before 1800, in a temp dir. */
async function migrateBefore1800(db: Db): Promise<void> {
  const dir = mkdtempSync(join(tmpdir(), "mig1800-"));
  for (const f of readdirSync(MIGRATIONS_DIR)) {
    if (parseInt(f, 10) < 1800) cpSync(join(MIGRATIONS_DIR, f), join(dir, f));
  }
  await migrate(db, dir);
  rmSync(dir, { recursive: true, force: true });
}

/** What Plan 11's 1104 does to the approval tables (unmerged). */
const PLAN_11_1104 = `
  ALTER TABLE approval_chains
    DROP CONSTRAINT approval_chains_subject_type_check;
  ALTER TABLE approval_chains
    ADD CONSTRAINT approval_chains_subject_type_check
    CHECK (subject_type IN ('expense-claim', 'pay-run-correction'));
  ALTER TABLE approval_requests
    DROP CONSTRAINT approval_requests_subject_type_check;
  ALTER TABLE approval_requests
    ADD CONSTRAINT approval_requests_subject_type_check
    CHECK (subject_type IN ('expense-claim', 'pay-run-correction'));
  ALTER TABLE approval_requests ALTER COLUMN claimant_employee_id
    DROP NOT NULL;`;

const SQL_1800 = readFileSync(
  join(MIGRATIONS_DIR, "1800_approval_spine.sql"), "utf8");

async function seed(db: Db) {
  await db.exec(`
    INSERT INTO companies (id, name, dek_wrapped, created_at)
      VALUES ('${C}', 'Co', 'x', '${AT}');
    INSERT INTO users (id, email, display_name, password_hash, created_at)
      VALUES ('${U}', 'u@example.com', 'U', 'x', '${AT}');`);
}

async function request(db: Db, type: string, claimant: string | null,
  n: number) {
  await db.query(
    `INSERT INTO approval_requests (id, company_id, subject_type,
       subject_id, status, current_step, submitted_by,
       claimant_employee_id, created_at)
     VALUES ($1, $2, $3, $4, 'pending', 1, $5, $6, $7)`,
    [`00000000-0000-4000-8000-00000000180${n}`, C, type,
      `00000000-0000-4000-8000-00000000190${n}`, U, claimant, AT]);
}

async function checks(db: Db, table: string): Promise<string[]> {
  const rows = await db.query<{ conname: string }>(
    `SELECT conname FROM pg_constraint WHERE contype = 'c'
     AND conrelid = $1::regclass AND pg_get_constraintdef(oid)
     LIKE '%subject_type%' ORDER BY conname`, [table]);
  return rows.map((r) => r.conname);
}

async function finalShape(db: Db) {
  expect(await checks(db, "approval_chains")).toEqual(
    ["approval_chains_subject_type_shape"]);
  expect(await checks(db, "approval_requests")).toEqual([
    "approval_requests_claimant_required",
    "approval_requests_subject_type_shape"]);
  await request(db, "period-close", null, 1);
  await request(db, "pay-run-correction", null, 2);
  await request(db, "expense-claim", E, 3);
  await expect(request(db, "expense-claim", null, 4))
    .rejects.toThrow(/approval_requests_claimant_required/);
  await expect(request(db, "Not A Type", null, 5))
    .rejects.toThrow(/approval_requests_subject_type_shape/);
  await expect(db.query(
    `INSERT INTO approval_chains (company_id, subject_type, version,
       tiers, over_limit_approver, updated_by, updated_at)
     VALUES ($1, 'x', 1, '[]', 'owner', $2, $3)`, [C, U, AT]))
    .rejects.toThrow(/approval_chains_subject_type_shape/);
}

describe("migration 1800: the approval spine, final shape", () => {
  it("applies on the current tree and sets the final constraints",
    async () => {
      const db = await openPglite();
      await migrateBefore1800(db);
      await seed(db);
      // An existing expense claim request survives the new CHECKs.
      await request(db, "expense-claim", E, 6);
      const applied = await migrate(db, MIGRATIONS_DIR);
      expect(applied).toContain("1800_approval_spine.sql");
      await finalShape(db);
      await db.close();
    });

  it("is correct when Plan 11's 1104 ran first", async () => {
    const db = await openPglite();
    await migrateBefore1800(db);
    await db.exec(PLAN_11_1104);
    await seed(db);
    await db.exec(SQL_1800);
    await finalShape(db);
    await db.close();
  });

  it("can be run twice", async () => {
    const db = await openPglite();
    await migrateBefore1800(db);
    await seed(db);
    await db.exec(SQL_1800);
    await db.exec(SQL_1800);
    await finalShape(db);
    await db.close();
  });

  it("a 1104 that arrives after 1800 fails loudly, not silently", async () => {
    const db = await openPglite();
    await migrateBefore1800(db);
    await db.exec(SQL_1800);
    await expect(db.exec(PLAN_11_1104)).rejects.toThrow(
      /approval_chains_subject_type_check/);
    await db.close();
  });
});
