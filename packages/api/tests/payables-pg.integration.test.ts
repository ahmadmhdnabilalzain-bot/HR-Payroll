import { randomUUID } from "node:crypto";
import { afterAll, afterEach, describe, expect, it } from "vitest";
import type { Db } from "../src/db/db";
import { AT, openWorld, type World } from "./helpers/journal-world";
import { ADMIN_URL, closeAll, freshPgPair } from "./helpers/pg-env";
import { COMPANY_A, COMPANY_B, USER_A, USER_B } from "./helpers/test-db";

/**
 * Payables tables on real PostgreSQL as the app role: row security
 * between companies, column grants, the frozen content of a submitted
 * bill, the bank detail that moves only with an approved request, and
 * one live payment proposal per bill.
 */
describe.skipIf(!ADMIN_URL)("payables on real PostgreSQL", () => {
  afterAll(closeAll);
  afterEach(closeAll);

  const hex = "ab".repeat(32);
  const supplier = (c: string, e: string, id = randomUUID()) => ({ id,
    sql: `INSERT INTO suppliers (id, company_id, entity_id, name, kind,
      created_by, created_at) VALUES ($1, $2, $3, 'Acme', 'company', $4,
      $5)`, args: [id, c, e, c === COMPANY_A ? USER_A : USER_B, AT] });

  async function seed(w: World, c: string, status = "draft") {
    const e = w.entity[c]!;
    const s = supplier(c, e);
    await w.admin.query(s.sql, s.args);
    const id = randomUUID();
    await w.admin.query(
      `INSERT INTO bills (id, company_id, entity_id, supplier_id, number,
         net_total, vat_total, gross_total, created_by, created_at)
       VALUES ($1, $2, $3, $4, 'N-1', 100, 5, 105, $5, $6)`,
      [id, c, e, s.id, USER_A, AT]);
    if (status !== "draft") {
      await w.admin.query(
        `UPDATE bills SET status = 'submitted', content_hash = $3,
           submitted_by = $4, submitted_at = $5 WHERE id = $1
           AND company_id = $2`, [id, c, hex, USER_A, AT]);
    }
    return { id, supplier: s.id, entity: e };
  }

  it("a company sees only its own suppliers, bills and reads",
    async () => {
      const w = await openWorld(() => freshPgPair(2));
      const a = await seed(w, COMPANY_A);
      await seed(w, COMPANY_B);
      await w.admin.query(
        `INSERT INTO document_reads (id, company_id, entity_id, source,
           reader_id, reader_kind, sha256, fields, created_by, created_at)
         VALUES ($1, $2, $3, 'manual', 'demo', 'demo', $4, '{}', $5, $6)`,
        [randomUUID(), COMPANY_A, a.entity, hex, USER_A, AT]);
      for (const t of ["suppliers", "bills", "document_reads"]) {
        const mine = await w.as(COMPANY_B, USER_B, (tx) => tx.query(
          `SELECT id FROM ${t}`));
        expect(mine.length, t).toBe(t === "document_reads" ? 0 : 1);
      }
    });

  it("a bill is written by its company only, and never deleted",
    async () => {
      const w = await openWorld(() => freshPgPair(2));
      const a = await seed(w, COMPANY_A);
      await expect(w.as(COMPANY_B, USER_B, (tx) => tx.query(
        `INSERT INTO bills (id, company_id, entity_id, supplier_id,
           net_total, vat_total, gross_total, created_by, created_at)
         VALUES ($1, $2, $3, $4, 1, 0, 1, $5, $6)`,
        [randomUUID(), COMPANY_A, a.entity, a.supplier, USER_B, AT])))
        .rejects.toThrow();
      await expect(w.as(COMPANY_A, USER_A, (tx) => tx.query(
        "DELETE FROM bills WHERE id = $1", [a.id]))).rejects.toThrow();
      await expect(w.as(COMPANY_A, USER_A, (tx) => tx.query(
        "UPDATE bills SET created_by = $2 WHERE id = $1", [a.id, USER_B])))
        .rejects.toThrow(/permission denied/);
    });

  it("a submitted bill is frozen and moves only along its path",
    async () => {
      const w = await openWorld(() => freshPgPair(2));
      const a = await seed(w, COMPANY_A, "submitted");
      const upd = (sql: string) => w.as(COMPANY_A, USER_A, (tx) =>
        tx.query(sql, [a.id]));
      await expect(upd("UPDATE bills SET number = 'X' WHERE id = $1"))
        .rejects.toThrow(/frozen/);
      await expect(upd("UPDATE bills SET gross_total = 1 WHERE id = $1"))
        .rejects.toThrow(/frozen/);
      await expect(upd("UPDATE bills SET status = 'booked' WHERE id = $1"))
        .rejects.toThrow(/cannot move/);
      await expect(w.as(COMPANY_A, USER_A, (tx) => tx.query(
        "UPDATE bills SET status = 'signed-off', decided_by = $2, " +
        "decided_at = $3 WHERE id = $1", [a.id, USER_A, AT])))
        .rejects.toThrow();
      await w.as(COMPANY_A, USER_A, (tx) => tx.query(
        "UPDATE bills SET status = 'signed-off', decided_by = $2, " +
        "decided_at = $3 WHERE id = $1", [a.id, USER_B, AT]));
    });

  it("a bill starts as a draft, whoever inserts it", async () => {
    const w = await openWorld(() => freshPgPair(2));
    const a = await seed(w, COMPANY_A);
    await expect(w.as(COMPANY_A, USER_A, (tx) => tx.query(
      `INSERT INTO bills (id, company_id, entity_id, supplier_id, status,
         net_total, vat_total, gross_total, content_hash, submitted_by,
         created_by, created_at)
       VALUES ($1, $2, $3, $4, 'signed-off', 1, 0, 1, $5, $6, $6, $7)`,
      [randomUUID(), COMPANY_A, a.entity, a.supplier, hex, USER_A, AT])))
      .rejects.toThrow(/starts as an undecided draft/);
  });

  it("a bank detail moves only with an approved, unapplied request",
    async () => {
      const w = await openWorld(() => freshPgPair(2));
      const a = await seed(w, COMPANY_A);
      const bank = (tx: Db) => tx.query(
        `UPDATE suppliers SET bank_kind = 'foreign', bank_enc = 'sealed',
           bank_version = 1 WHERE id = $1`, [a.supplier]);
      await expect(w.as(COMPANY_A, USER_A, bank)).rejects.toThrow(
        /approved change request/);
      await expect(w.as(COMPANY_A, USER_A, (tx) => tx.query(
        `INSERT INTO suppliers (id, company_id, entity_id, name, kind,
           bank_kind, bank_enc, created_by, created_at)
         VALUES ($1, $2, $3, 'N', 'company', 'foreign', 'x', $4, $5)`,
        [randomUUID(), COMPANY_A, a.entity, USER_A, AT])))
        .rejects.toThrow(/starts with no bank detail/);
      const req = randomUUID();
      await w.as(COMPANY_A, USER_A, (tx) => tx.query(
        `INSERT INTO supplier_change_requests (id, company_id, entity_id,
           supplier_id, new_bank_kind, new_bank_enc, reason, requested_by,
           requested_at) VALUES ($1, $2, $3, $4, 'foreign', 'sealed',
           'New bank', $5, $6)`,
        [req, COMPANY_A, a.entity, a.supplier, USER_A, AT]));
      await expect(w.as(COMPANY_A, USER_A, bank)).rejects.toThrow(
        /approved change request/);
      await expect(w.as(COMPANY_A, USER_A, (tx) => tx.query(
        `UPDATE supplier_change_requests SET status = 'approved',
           decided_by = $2, decided_at = $3 WHERE id = $1`,
        [req, USER_A, AT]))).rejects.toThrow();
      await w.as(COMPANY_A, USER_A, (tx) => tx.query(
        `UPDATE supplier_change_requests SET status = 'approved',
           decided_by = $2, decided_at = $3 WHERE id = $1`,
        [req, USER_B, AT]));
      await w.as(COMPANY_A, USER_A, bank);
      // A different sealed text is not what the request approved.
      await expect(w.as(COMPANY_A, USER_A, (tx) => tx.query(
        `UPDATE suppliers SET bank_enc = 'other', bank_version = 2
         WHERE id = $1`, [a.supplier]))).rejects.toThrow(
        /approved change request/);
    });

  it("one live payment proposal per booked bill", async () => {
    const w = await openWorld(() => freshPgPair(2));
    const a = await seed(w, COMPANY_A, "submitted");
    await w.admin.query(
      `ALTER TABLE bills DISABLE TRIGGER bills_guard`);
    await w.admin.query(
      `UPDATE bills SET status = 'booked', decided_by = $3, decided_at = $4
       WHERE id = $1 AND company_id = $2`, [a.id, COMPANY_A, USER_B, AT]);
    await w.admin.query(`ALTER TABLE bills ENABLE TRIGGER bills_guard`);
    const batch = async () => {
      const id = randomUUID();
      await w.as(COMPANY_A, USER_A, async (tx) => {
        await tx.query(
          `INSERT INTO payment_batches (id, company_id, entity_id, total,
             content_hash, proposed_by, proposed_at)
           VALUES ($1, $2, $3, 105, $4, $5, $6)`,
          [id, COMPANY_A, a.entity, hex, USER_A, AT]);
        await tx.query(
          `INSERT INTO payment_batch_items (company_id, batch_id, line_no,
             bill_id, supplier_id, amount, bank_version)
           VALUES ($1, $2, 1, $3, $4, 105, 0)`,
          [COMPANY_A, id, a.id, a.supplier]);
      });
      return id;
    };
    const first = await batch();
    await expect(batch()).rejects.toThrow(/one_live|duplicate key/);
    await expect(w.as(COMPANY_A, USER_A, (tx) => tx.query(
      `UPDATE payment_batch_items SET live = false WHERE batch_id = $1`,
      [first]))).rejects.toThrow(/declined/);
    await w.as(COMPANY_A, USER_A, async (tx) => {
      await tx.query(
        `UPDATE payment_batches SET status = 'declined', decided_by = $2,
           decided_at = $3 WHERE id = $1`, [first, USER_B, AT]);
      await tx.query(
        `UPDATE payment_batch_items SET live = false WHERE batch_id = $1`,
        [first]);
    });
    await batch();
  });

  it("a payment item holds a booked bill in full, nothing else",
    async () => {
      const w = await openWorld(() => freshPgPair(2));
      const a = await seed(w, COMPANY_A);
      const id = randomUUID();
      await w.as(COMPANY_A, USER_A, (tx) => tx.query(
        `INSERT INTO payment_batches (id, company_id, entity_id, total,
           content_hash, proposed_by, proposed_at)
         VALUES ($1, $2, $3, 105, $4, $5, $6)`,
        [id, COMPANY_A, a.entity, hex, USER_A, AT]));
      await expect(w.as(COMPANY_A, USER_A, (tx) => tx.query(
        `INSERT INTO payment_batch_items (company_id, batch_id, line_no,
           bill_id, supplier_id, amount, bank_version)
         VALUES ($1, $2, 1, $3, $4, 105, 0)`,
        [COMPANY_A, id, a.id, a.supplier]))).rejects.toThrow(
        /booked bills/);
    });

  it("a document read is write-once", async () => {
    const w = await openWorld(() => freshPgPair(2));
    const a = await seed(w, COMPANY_A);
    const id = randomUUID();
    await w.as(COMPANY_A, USER_A, (tx) => tx.query(
      `INSERT INTO document_reads (id, company_id, entity_id, source,
         reader_id, reader_kind, sha256, fields, created_by, created_at)
       VALUES ($1, $2, $3, 'manual', 'demo', 'demo', $4, '{}', $5, $6)`,
      [id, COMPANY_A, a.entity, hex, USER_A, AT]));
    await expect(w.as(COMPANY_A, USER_A, (tx) => tx.query(
      "UPDATE document_reads SET sha256 = $2 WHERE id = $1",
      [id, "0".repeat(64)]))).rejects.toThrow();
    await expect(w.as(COMPANY_A, USER_A, (tx) => tx.query(
      "DELETE FROM document_reads WHERE id = $1", [id]))).rejects.toThrow();
  });
});
