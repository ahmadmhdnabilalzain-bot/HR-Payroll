import type { RollbackBlocker } from "@payroll/contract";
import type { Db } from "../db/db";
import type { BatchRow } from "./batches";

interface FkColumn {
  tbl: string;
  col: string;
  tagged: boolean;
  scoped: boolean;
}

/**
 * Every column that references `employees(id)` (the id part of the
 * composite company-scoped keys), from the catalogue, so a table added
 * by a later plan is checked too.
 */
export async function employeeReferences(tx: Db): Promise<FkColumn[]> {
  return tx.query<FkColumn>(
    `SELECT c.conrelid::regclass::text AS tbl, a.attname AS col,
       EXISTS (SELECT 1 FROM pg_attribute t WHERE t.attrelid = c.conrelid
         AND t.attname = 'import_batch_id' AND NOT t.attisdropped)
         AS tagged,
       EXISTS (SELECT 1 FROM pg_attribute t WHERE t.attrelid = c.conrelid
         AND t.attname = 'company_id' AND NOT t.attisdropped) AS scoped
     FROM pg_constraint c
     CROSS JOIN LATERAL unnest(c.conkey, c.confkey) AS k(src, dst)
     JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = k.src
     JOIN pg_attribute d ON d.attrelid = c.confrelid AND d.attnum = k.dst
     WHERE c.contype = 'f' AND c.confrelid = 'employees'::regclass
       AND d.attname = 'id'
     ORDER BY 1, 2`);
}

async function payRunAfter(tx: Db, companyId: string, b: BatchRow)
  : Promise<RollbackBlocker[]> {
  const rows = await tx.query(
    `SELECT 1 FROM pay_runs WHERE company_id = $1 AND status <> 'void'
       AND created_at > $2 LIMIT 1`, [companyId, b.committed_at]);
  return rows.length === 0 ? [] : [{ code: "PAY_RUN_AFTER_IMPORT",
    entityId: null, tables: ["pay_runs"] }];
}

async function inUse(tx: Db, companyId: string, b: BatchRow,
  id: string): Promise<string[]> {
  const out: string[] = [];
  for (const fk of await employeeReferences(tx)) {
    // RLS limits every read to this tenant; company_id is belt and braces.
    const scope = fk.scoped ? "company_id = $1" : "$1::uuid IS NOT NULL";
    const untagged = fk.tagged
      ? ` AND import_batch_id IS DISTINCT FROM $3` : "";
    const rows = await tx.query(
      `SELECT 1 FROM ${fk.tbl} WHERE ${scope} AND "${fk.col}" = $2
       ${untagged} LIMIT 1`, fk.tagged ? [companyId, id, b.id]
        : [companyId, id]);
    if (rows.length > 0 && !out.includes(fk.tbl)) out.push(fk.tbl);
  }
  return out;
}

async function changed(tx: Db, companyId: string, b: BatchRow)
  : Promise<RollbackBlocker[]> {
  const rows = await tx.query<{ entity_id: string; entity_type: string }>(
    `SELECT DISTINCT r.entity_id, r.entity_type FROM import_rows r
     WHERE r.company_id = $1 AND r.batch_id = $2 AND r.action <> 'skip'
       AND r.entity_type <> 'leave-adjustment' AND r.after_version IS
         DISTINCT FROM (CASE WHEN r.entity_type = 'attendance'
           THEN (SELECT md5(a::text) FROM attendance a
             WHERE a.company_id = r.company_id AND a.id = r.entity_id)
           ELSE (SELECT md5(e::text) FROM employees e
             WHERE e.company_id = r.company_id AND e.id = r.entity_id) END)
     ORDER BY r.entity_id`, [companyId, b.id]);
  const ids = [...new Set(rows.map((r) => r.entity_id))];
  return ids.map((id) => ({ code: "CHANGED_SINCE_IMPORT", entityId: id,
    tables: [...new Set(rows.filter((r) => r.entity_id === id)
      .map((r) => r.entity_type === "attendance" ? "attendance"
        : "employees"))] }));
}

/** Created employees still referenced by rows outside this batch. */
export async function inUseBlockers(tx: Db, companyId: string,
  b: BatchRow): Promise<RollbackBlocker[]> {
  const out: RollbackBlocker[] = [];
  const created = await tx.query<{ id: string }>(
    `SELECT id FROM employees WHERE company_id = $1
       AND import_batch_id = $2 ORDER BY id`, [companyId, b.id]);
  for (const { id } of created) {
    const tables = await inUse(tx, companyId, b, id);
    if (tables.length > 0) {
      out.push({ code: "EMPLOYEE_IN_USE", entityId: id, tables });
    }
  }
  return out;
}

/** A pay run after the commit, or an entity changed since the batch. */
export async function stateBlockers(tx: Db, companyId: string,
  b: BatchRow): Promise<RollbackBlocker[]> {
  return [...await payRunAfter(tx, companyId, b),
    ...await changed(tx, companyId, b)];
}

/**
 * What stops a rollback: a pay run created after the commit; a created
 * employee referenced by rows outside this batch; an entity changed
 * since the batch wrote it. (The rollback checks references again
 * after its compensating writes, so a manager link the batch itself
 * set does not block.)
 */
export async function rollbackBlockers(tx: Db, companyId: string,
  b: BatchRow): Promise<RollbackBlocker[]> {
  const state = await stateBlockers(tx, companyId, b);
  return [...state.filter((x) => x.code === "PAY_RUN_AFTER_IMPORT"),
    ...await inUseBlockers(tx, companyId, b),
    ...state.filter((x) => x.code !== "PAY_RUN_AFTER_IMPORT")];
}
