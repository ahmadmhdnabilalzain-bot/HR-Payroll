import {
  IMPORT_FIELDS,
  type ColumnMapping,
  type ImportBatch,
  type ImportCounts,
  type ImportUpload,
  type MappingUpdate,
} from "@payroll/contract";
import { assistAudit } from "../assist/audit";
import type { AuditData } from "../audit/audit";
import type { Db } from "../db/db";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { safeFileName } from "../files/names";
import {
  decodeImport,
  loadParsed,
  parseImport,
  sha256Bytes,
  storeImportFile,
  type Parsed,
} from "./parse";
import { suggestMapping } from "./suggest";

export interface BatchRow {
  id: string;
  kind: ImportBatch["kind"];
  format: ImportBatch["format"];
  file_name: string;
  sheet_name: string | null;
  sha256: string;
  blob_key: string;
  row_count: number;
  columns: string[];
  suggested: ColumnMapping;
  mapping: ColumnMapping | null;
  status: ImportBatch["status"];
  counts: ImportCounts | null;
  plan_hash: string | null;
  created_by: string;
  created_at: string;
  validated_at: string | null;
  committed_by: string | null;
  committed_at: string | null;
  rolled_back_at: string | null;
}

export const toBatch = (r: BatchRow): ImportBatch => ({ id: r.id,
  kind: r.kind, format: r.format, fileName: r.file_name,
  sheetName: r.sheet_name, rowCount: r.row_count, columns: r.columns,
  suggested: r.suggested, mapping: r.mapping, status: r.status,
  counts: r.counts, planHash: r.plan_hash, createdBy: r.created_by,
  createdAt: r.created_at, validatedAt: r.validated_at,
  committedAt: r.committed_at, rolledBackAt: r.rolled_back_at });

const company = (ctx: ReqCtx) => ctx.tenant!.companyId;

export async function importAudit(ctx: ReqCtx, action: string,
  id: string, data: AuditData): Promise<void> {
  await assistAudit(ctx.tx, { companyId: company(ctx),
    at: ctx.deps.now().toISOString(), actorUserId: ctx.user!.id, action,
    entityType: "import-batch", entityId: id, data });
}

/** One batch of the company (404 otherwise), optionally locked. */
export async function loadBatch(tx: Db, companyId: string, id: string,
  lock = false): Promise<BatchRow> {
  const [r] = await tx.query<BatchRow>(
    `SELECT * FROM import_batches WHERE company_id = $1 AND id = $2
     ${lock ? "FOR UPDATE" : ""}`, [companyId, id]);
  if (r === undefined) throw new ApiError("NOT_FOUND");
  return r;
}

async function insertBatch(ctx: ReqCtx, id: string, body: ImportUpload,
  p: Parsed, bytes: Uint8Array, blobKey: string): Promise<BatchRow> {
  const [row] = await ctx.tx.query<BatchRow>(
    `INSERT INTO import_batches (id, company_id, kind, format, file_name,
       sheet_name, sha256, blob_key, row_count, columns, suggested,
       status, created_by, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 'uploaded',
       $12, $13) RETURNING *`,
    [id, company(ctx), body.kind, p.format, safeFileName(body.fileName),
      p.sheetName, sha256Bytes(bytes), blobKey, p.grid.rows.length,
      JSON.stringify(p.grid.headers.map((h) => h.slice(0, 100))),
      JSON.stringify(suggestMapping(body.kind, p.grid.headers)),
      ctx.user!.id, ctx.deps.now().toISOString()]);
  return row!;
}

/** POST /v1/imports: decode, sniff, parse, store encrypted. */
export async function createImport(ctx: ReqCtx<ImportUpload>)
  : Promise<ImportBatch> {
  const bytes = decodeImport(ctx.body.contentBase64);
  const parsed = parseImport(bytes);
  const id = ctx.deps.newId();
  const key = await storeImportFile(ctx, id, bytes);
  const row = await insertBatch(ctx, id, ctx.body, parsed, bytes, key);
  await importAudit(ctx, "import.uploaded", id, { batchId: id,
    importKind: row.kind, importFormat: row.format,
    rowCount: row.row_count });
  return toBatch(row);
}

export async function listImports(ctx: ReqCtx)
  : Promise<{ items: ImportBatch[] }> {
  const rows = await ctx.tx.query<BatchRow>(
    `SELECT * FROM import_batches WHERE company_id = $1
     ORDER BY created_at DESC, id`, [company(ctx)]);
  return { items: rows.map(toBatch) };
}

export async function getImport(ctx: ReqCtx<unknown, unknown,
  { id: string }>): Promise<ImportBatch> {
  return toBatch(await loadBatch(ctx.tx, company(ctx), ctx.params.id));
}

/** The grid of a stored batch (re-read, decrypted, checked). */
export async function loadGrid(ctx: ReqCtx, b: BatchRow) {
  return (await loadParsed(ctx, b)).grid;
}

const EDITABLE = ["uploaded", "mapped", "validated"];

function checkMapping(b: BatchRow, m: ColumnMapping): void {
  const keys = new Set(IMPORT_FIELDS[b.kind].map((f) => f.key));
  const bad = (reason: string) => new ApiError("IMPORT_MAPPING_INVALID",
    undefined, { reason });
  if (Object.keys(m).some((k) => !keys.has(k))) throw bad("unknown-field");
  const cols = Object.values(m);
  if (cols.some((c) => c >= b.columns.length)) {
    throw bad("column-out-of-range");
  }
  if (new Set(cols).size !== cols.length) throw bad("column-used-twice");
}

/** PUT /v1/imports/{id}/mapping: until commit; clears the dry run. */
export async function putMapping(ctx: ReqCtx<MappingUpdate, unknown,
  { id: string }>): Promise<ImportBatch> {
  const b = await loadBatch(ctx.tx, company(ctx), ctx.params.id, true);
  if (!EDITABLE.includes(b.status)) {
    throw new ApiError("IMPORT_NOT_EDITABLE");
  }
  checkMapping(b, ctx.body.mapping);
  const [row] = await ctx.tx.query<BatchRow>(
    `UPDATE import_batches SET mapping = $3, status = 'mapped',
       counts = NULL, plan_hash = NULL, validated_at = NULL
     WHERE company_id = $1 AND id = $2 RETURNING *`,
    [company(ctx), b.id, JSON.stringify(ctx.body.mapping)]);
  await importAudit(ctx, "import.mapped", b.id, { batchId: b.id,
    importFields: Object.keys(ctx.body.mapping).sort() });
  return toBatch(row!);
}
