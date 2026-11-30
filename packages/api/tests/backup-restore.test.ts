import { PGlite, types } from "@electric-sql/pglite";
import { describe, expect, it } from "vitest";
import { appendAudit, verifyChain, type AuditInput } from "../src/audit/audit";
import { isoTimestamp, type Db } from "../src/db/db";
import { withTenant } from "../src/db/tenant";
import {
  COMPANY_A,
  COMPANY_B,
  USER_A,
  createTestDb,
  seedTwoBareCompanies,
} from "./helpers/test-db";

/**
 * The restore proof of deploy/restore-test.sh on the embedded database:
 * a migrated database with data and audit chains is dumped (its whole
 * data directory), restored into a fresh database, the per-table row
 * counts match and every chain verifies; one edited row in the copy is
 * found. The shell scripts themselves (pg_dump, pg_restore) are run
 * against a real PostgreSQL 16 by hand, see docs/ops/runbook.md.
 */
const PARSERS = {
  [types.INT8]: (v: string) => BigInt(v),
  [types.DATE]: (v: string) => v,
  [types.TIMESTAMPTZ]: (v: string) => isoTimestamp(v),
};

function asDb(pg: PGlite): Db {
  const db: Db = {
    query: async <T>(sql: string, params?: unknown[]) =>
      (await pg.query<T>(sql, params, { parsers: PARSERS })).rows,
    exec: async (sql) => {
      await pg.exec(sql);
    },
    transaction: (fn) => pg.transaction(async (tx) => fn({
      query: async <T>(sql: string, params?: unknown[]) =>
        (await tx.query<T>(sql, params, { parsers: PARSERS })).rows,
      exec: async (sql) => {
        await tx.exec(sql);
      },
      transaction: (inner) => inner(db),
      close: async () => {
        throw new Error("close() inside a transaction");
      },
    })),
    close: () => pg.close(),
  };
  return db;
}

const event = (n: number, companyId: string): AuditInput => ({
  companyId,
  at: `2026-03-01T08:00:0${n}.000Z`,
  actorUserId: companyId === COMPANY_A ? USER_A : null,
  action: "company.updated",
  entityType: "company",
  entityId: companyId,
  data: { changed: ["name"], count: n },
});

async function rowCounts(db: Db): Promise<Record<string, number>> {
  const tables = await db.query<{ tablename: string }>(
    `SELECT tablename FROM pg_tables WHERE schemaname = 'public'
     ORDER BY tablename`);
  const out: Record<string, number> = {};
  for (const { tablename } of tables) {
    const [row] = await db.query<{ n: bigint }>(
      `SELECT count(*) AS n FROM "${tablename}"`);
    out[tablename] = Number(row!.n);
  }
  return out;
}

const verify = (db: Db, companyId: string) =>
  withTenant(db, { companyId, userId: null },
    (tx) => verifyChain(tx, companyId));

async function dumpedCopy(): Promise<{ source: Db; copy: Db }> {
  const source = await createTestDb();
  await seedTwoBareCompanies(source);
  for (const n of [1, 2, 3]) {
    await withTenant(source, { companyId: COMPANY_A, userId: USER_A },
      (tx) => appendAudit(tx, event(n, COMPANY_A)));
  }
  await withTenant(source, { companyId: COMPANY_B, userId: null },
    (tx) => appendAudit(tx, event(1, COMPANY_B)));
  const raw = (source as Db & { raw: PGlite }).raw;
  const dump = await raw.dumpDataDir("none");
  const copy = asDb(await PGlite.create({ loadDataDir: dump,
    parsers: PARSERS }));
  return { source, copy };
}

describe("backup and restore proof (embedded database)", () => {
  it("restores every table and every audit chain intact", async () => {
    const { source, copy } = await dumpedCopy();
    try {
      const want = await rowCounts(source);
      expect(Object.keys(want).length).toBeGreaterThan(50);
      expect(want.audit_events).toBe(4);
      expect(await rowCounts(copy)).toEqual(want);
      expect(await verify(copy, COMPANY_A)).toEqual(
        { ok: true, checked: 3, firstBadSeq: null });
      expect(await verify(copy, COMPANY_B)).toEqual(
        { ok: true, checked: 1, firstBadSeq: null });
    } finally {
      await copy.close();
    }
  });

  it("an edited row in the copy makes the chain check fail", async () => {
    const { source, copy } = await dumpedCopy();
    try {
      await copy.exec(`ALTER TABLE audit_events DISABLE TRIGGER USER;
        UPDATE audit_events SET data = '{"changed":["wps"]}'
        WHERE company_id = '${COMPANY_A}' AND seq = 2;`);
      expect(await verify(copy, COMPANY_A)).toEqual(
        { ok: false, checked: 3, firstBadSeq: 2 });
      expect((await verify(source, COMPANY_A)).ok).toBe(true);
      expect((await verify(copy, COMPANY_B)).ok).toBe(true);
    } finally {
      await copy.close();
    }
  });

  it("a deleted row makes the row counts differ", async () => {
    const { source, copy } = await dumpedCopy();
    try {
      await copy.exec(`ALTER TABLE audit_events DISABLE TRIGGER USER;
        DELETE FROM audit_events
        WHERE company_id = '${COMPANY_A}' AND seq = 3;`);
      expect(await rowCounts(copy)).not.toEqual(await rowCounts(source));
      expect((await verify(copy, COMPANY_A)).ok).toBe(false);
    } finally {
      await copy.close();
    }
  });
});
