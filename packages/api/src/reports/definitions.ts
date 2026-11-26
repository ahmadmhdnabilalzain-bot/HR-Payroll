import {
  EXPORT_DELIVERY_NOTE,
  type ReportDefinition,
  type ReportExport,
  type ReportSpec,
} from "@payroll/contract";
import { ownerAudit } from "../audit/owner-audit";
import type { Db } from "../db/db";
import { readFile } from "../files/files";
import { BinaryReply, type ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { dubaiDate } from "../time/dubai";
import { DATASETS } from "./datasets";
import { exportDefinition } from "./run";

interface DefRow { id: string; name: string; spec: ReportSpec;
  status: ReportDefinition["status"]; created_by: string;
  created_at: string; updated_at: string }

const toDef = (r: DefRow): ReportDefinition => ({ id: r.id, name: r.name,
  spec: r.spec, status: r.status, createdBy: r.created_by,
  createdAt: r.created_at, updatedAt: r.updated_at });

/** Unknown columns are refused when a definition is saved. */
function checkSpec(spec: ReportSpec): void {
  const known = new Set(DATASETS[spec.dataset].info.columns.map((c) =>
    c.id));
  const bad = [...spec.columns, ...(spec.sort ? [spec.sort.column] : [])]
    .filter((c) => !known.has(c));
  if (bad.length > 0) {
    throw new ApiError("REPORT_COLUMN_UNKNOWN", undefined, { columns: bad });
  }
}

export async function listDatasets() {
  return { items: Object.values(DATASETS).map((d) => d.info) };
}

export async function listDefinitions(ctx: ReqCtx) {
  const rows = await ctx.tx.query<DefRow>(`SELECT * FROM report_definitions
    WHERE company_id = $1 ORDER BY created_at, id`, [ctx.tenant!.companyId]);
  return { items: rows.map(toDef) };
}

async function audit(ctx: ReqCtx, action: string, id: string) {
  await ownerAudit(ctx.tx, { companyId: ctx.tenant!.companyId,
    at: ctx.deps.now().toISOString(), actorUserId: ctx.user!.id, action,
    entityType: "report-definition", entityId: id,
    data: { definitionId: id } });
}

export async function createDefinition(ctx: ReqCtx<{ name: string;
  spec: ReportSpec }>): Promise<ReportDefinition> {
  checkSpec(ctx.body.spec);
  const at = ctx.deps.now().toISOString();
  const [r] = await ctx.tx.query<DefRow>(`INSERT INTO report_definitions
      (id, company_id, name, spec, status, created_by, created_at,
      updated_at) VALUES ($1, $2, $3, $4, 'active', $5, $6, $6)
    RETURNING *`, [ctx.deps.newId(), ctx.tenant!.companyId, ctx.body.name,
    JSON.stringify(ctx.body.spec), ctx.user!.id, at]);
  await audit(ctx, "report.definition-created", r!.id);
  return toDef(r!);
}

export async function loadDefinition(tx: Db, c: string, id: string,
  lock = false): Promise<DefRow> {
  const [r] = await tx.query<DefRow>(`SELECT * FROM report_definitions
    WHERE company_id = $1 AND id = $2 ${lock ? "FOR UPDATE" : ""}`, [c, id]);
  if (r === undefined) throw new ApiError("NOT_FOUND");
  return r;
}

export async function updateDefinition(ctx: ReqCtx<{ name?: string;
  spec?: ReportSpec; status?: ReportDefinition["status"] }, unknown,
  { id: string }>): Promise<ReportDefinition> {
  const c = ctx.tenant!.companyId;
  const cur = await loadDefinition(ctx.tx, c, ctx.params.id, true);
  if (ctx.body.spec !== undefined) checkSpec(ctx.body.spec);
  const [r] = await ctx.tx.query<DefRow>(`UPDATE report_definitions SET
      name = $3, spec = $4, status = $5, updated_at = $6
    WHERE company_id = $1 AND id = $2 RETURNING *`, [c, cur.id,
    ctx.body.name ?? cur.name, JSON.stringify(ctx.body.spec ?? cur.spec),
    ctx.body.status ?? cur.status, ctx.deps.now().toISOString()]);
  await audit(ctx, "report.definition-updated", cur.id);
  return toDef(r!);
}

/** POST /v1/report-definitions/{id}/exports (MFA). */
export async function exportNow(ctx: ReqCtx<{ format: "csv" | "pdf" },
  unknown, { id: string }>): Promise<ReportExport> {
  const c = ctx.tenant!.companyId;
  await loadDefinition(ctx.tx, c, ctx.params.id);
  return exportDefinition({ tx: ctx.tx, deps: ctx.deps, companyId: c,
    userId: ctx.user!.id }, ctx.params.id, ctx.body.format, null,
  dubaiDate(ctx.deps.now()));
}

interface ExportRow { id: string; definition_id: string;
  schedule_id: string | null; format: "csv" | "pdf"; file_id: string;
  row_count: number; created_by: string; created_at: string;
  run_on: string }

const toExport = (r: ExportRow): ReportExport => ({ id: r.id,
  definitionId: r.definition_id, scheduleId: r.schedule_id,
  format: r.format, fileName: `report-${r.run_on}-${r.id.slice(0, 8)}.` +
    r.format, rowCount: r.row_count, createdBy: r.created_by,
  createdAt: r.created_at });

export async function listExports(ctx: ReqCtx) {
  const rows = await ctx.tx.query<ExportRow>(`SELECT * FROM report_exports
    WHERE company_id = $1 AND file_id IS NOT NULL
    ORDER BY created_at DESC, id`, [ctx.tenant!.companyId]);
  return { items: rows.map(toExport), deliveryNote: EXPORT_DELIVERY_NOTE };
}

/** GET /v1/report-exports/{id}/download (MFA): the stored file. */
export async function downloadExport(ctx: ReqCtx<unknown, unknown,
  { id: string }>): Promise<BinaryReply> {
  const c = ctx.tenant!.companyId;
  const [r] = await ctx.tx.query<ExportRow>(`SELECT * FROM report_exports
    WHERE company_id = $1 AND id = $2 AND file_id IS NOT NULL`,
  [c, ctx.params.id]);
  if (r === undefined) throw new ApiError("NOT_FOUND");
  const f = await readFile(ctx, r.file_id, `report-export:${r.id}`);
  await ownerAudit(ctx.tx, { companyId: c, at: ctx.deps.now().toISOString(),
    actorUserId: ctx.user!.id, action: "report.downloaded",
    entityType: "report-export", entityId: r.id,
    data: { exportId: r.id, format: r.format } });
  return new BinaryReply(f.bytes, r.format === "csv"
    ? "text/csv; charset=utf-8" : "application/pdf", toExport(r).fileName);
}
