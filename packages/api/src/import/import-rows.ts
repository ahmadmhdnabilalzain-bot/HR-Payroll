import type { ImportEntityType } from "@payroll/contract";
import { companyKey } from "../files/files";
import type { ReqCtx } from "../http/context";

export interface ImportRowRow {
  row: number;
  entity_type: ImportEntityType;
  entity_id: string | null;
  action: "create" | "update" | "skip";
  after_version: string | null;
  before_enc: string | null;
}

const aad = (c: string, batch: string, row: number, type: string) =>
  `${c}:import_rows:before:${batch}:${row}:${type}`;

/** One applied (or skipped) row; `before` is encrypted when given. */
export async function writeImportRow(ctx: ReqCtx, batchId: string,
  r: { row: number; type: ImportEntityType; entityId: string | null;
    action: ImportRowRow["action"]; before?: unknown }): Promise<void> {
  const c = ctx.tenant!.companyId;
  const before = r.before === undefined ? null
    : (await companyKey(ctx)).encrypt(aad(c, batchId, r.row, r.type),
      JSON.stringify(r.before));
  await ctx.tx.query(
    `INSERT INTO import_rows (company_id, batch_id, row, entity_type,
       entity_id, action, before_enc) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [c, batchId, r.row, r.type, r.entityId, r.action, before]);
}

export async function importRows(ctx: ReqCtx, batchId: string)
  : Promise<ImportRowRow[]> {
  return ctx.tx.query<ImportRowRow>(
    `SELECT row, entity_type, entity_id, action, after_version, before_enc
     FROM import_rows WHERE company_id = $1 AND batch_id = $2
     ORDER BY row, entity_type`, [ctx.tenant!.companyId, batchId]);
}

/** The decrypted prior values of an update row. */
export async function beforeOf<T>(ctx: ReqCtx, batchId: string,
  r: ImportRowRow): Promise<T> {
  const key = await companyKey(ctx);
  return JSON.parse(key.decrypt(aad(ctx.tenant!.companyId, batchId, r.row,
    r.entity_type), r.before_enc!)) as T;
}

const EMPLOYEE_TYPES = ["employee", "salary", "bank"];

/**
 * After the last write of the batch: each row's entity version (the
 * employee for employee, salary and bank rows; the record for
 * attendance), so a later change blocks rollback.
 */
export async function stampVersions(ctx: ReqCtx, batchId: string)
  : Promise<void> {
  const c = ctx.tenant!.companyId;
  await ctx.tx.query(
    `UPDATE import_rows r SET after_version = (SELECT md5(e::text)
       FROM employees e WHERE e.company_id = r.company_id
       AND e.id = r.entity_id)
     WHERE r.company_id = $1 AND r.batch_id = $2
       AND r.entity_type = ANY($3::text[]) AND r.action <> 'skip'`,
    [c, batchId, EMPLOYEE_TYPES]);
  await ctx.tx.query(
    `UPDATE import_rows r SET after_version = (SELECT md5(a::text)
       FROM attendance a WHERE a.company_id = r.company_id
       AND a.id = r.entity_id)
     WHERE r.company_id = $1 AND r.batch_id = $2
       AND r.entity_type = 'attendance' AND r.action <> 'skip'`,
    [c, batchId]);
}
