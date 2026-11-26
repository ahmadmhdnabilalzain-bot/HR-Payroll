import type {
  ReportDefinition,
  ReportExport,
  ReportResult,
  ReportSpec,
} from "@payroll/contract";
import { ownerAudit } from "../audit/owner-audit";
import type { Db } from "../db/db";
import type { HandlerDeps } from "../deps";
import { renderTablePdf } from "../export/pdf-table";
import { storeGeneratedFile } from "../files/generated";
import { toCsv } from "../http/csv";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { dubaiDate } from "../time/dubai";
import { DATASETS } from "./datasets";
import { loadRows } from "./load";
import { resolveFilters } from "./next-run";

/** Product bounds, not law. */
export const REPORT_MAX_ROWS = 20_000;
export const REPORT_MAX_PDF_ROWS = 5_000;

/** What a scheduled run has instead of a request. */
export interface JobCtx {
  tx: Db;
  deps: HandlerDeps;
  companyId: string;
  userId: string;
}

function columnsOf(spec: ReportSpec) {
  const info = DATASETS[spec.dataset].info;
  const known = new Map(info.columns.map((c) => [c.id, c]));
  const bad = [...spec.columns, ...(spec.sort ? [spec.sort.column] : [])]
    .filter((c) => !known.has(c));
  if (bad.length > 0) {
    throw new ApiError("REPORT_COLUMN_UNKNOWN", undefined, { columns: bad });
  }
  return spec.columns.map((id) => known.get(id)!);
}

function sortRows(rows: Record<string, string | null>[], spec: ReportSpec,
  kind: string) {
  const s = spec.sort;
  if (s === undefined) return rows;
  const num = kind === "money" || kind === "signed-money" || kind === "int";
  const key = (v: string | null) => v ?? "";
  return [...rows].sort((a, b) => {
    const x = key(a[s.column]!);
    const y = key(b[s.column]!);
    const d = num ? Number(x) - Number(y) : x.localeCompare(y);
    return s.dir === "asc" ? d : -d;
  });
}

export async function computeReport(tx: Db, deps: HandlerDeps, c: string,
  spec: ReportSpec): Promise<ReportResult> {
  const cols = columnsOf(spec);
  const f = resolveFilters(spec.filters, dubaiDate(deps.now()));
  const def = DATASETS[spec.dataset];
  const built = def.build(await loadRows(tx, deps, c, spec.dataset, f), f);
  if (built.length > REPORT_MAX_ROWS) throw new ApiError("REPORT_TOO_LARGE");
  const kind = def.info.columns.find((x) => x.id === spec.sort?.column)
    ?.kind ?? "text";
  const rows = sortRows(built, spec, kind).map((r) =>
    cols.map((col) => r[col.id] ?? null));
  return { dataset: spec.dataset, columns: cols.map((x) => ({ id: x.id,
    label: x.label })), rows, notes: def.info.notes,
  resolved: { fromPeriod: f.periods[0]!, toPeriod: f.periods.at(-1)!,
    asOf: f.asOf }, generatedAt: deps.now().toISOString() };
}

export async function runReport(ctx: ReqCtx<ReportSpec>)
  : Promise<ReportResult> {
  return computeReport(ctx.tx, ctx.deps, ctx.tenant!.companyId, ctx.body);
}

interface DefRow { id: string; name: string; spec: ReportSpec;
  status: ReportDefinition["status"] }

const alignOf = (k: string): "left" | "right" =>
  k === "money" || k === "signed-money" || k === "int" ? "right" : "left";

async function render(r: ReportResult, name: string, format: "csv" | "pdf",
  at: Date): Promise<Uint8Array> {
  if (format === "csv") {
    return new TextEncoder().encode(toCsv(null, r.columns.map((c) =>
      c.label), r.rows));
  }
  if (r.rows.length > REPORT_MAX_PDF_ROWS) {
    throw new ApiError("REPORT_TOO_LARGE_FOR_PDF");
  }
  const info = DATASETS[r.dataset].info;
  return renderTablePdf({ title: name, meta: [["Generated", r.generatedAt]],
    columns: r.columns.map((c) => ({ label: c.label, width: 1,
      align: alignOf(info.columns.find((x) => x.id === c.id)!.kind) })),
    rows: r.rows.map((x) => x.map((v) => v ?? "")), notes: r.notes }, at);
}

/** Renders, stores and records one export of a definition. */
export async function exportDefinition(c: JobCtx, defId: string,
  format: "csv" | "pdf", scheduleId: string | null, runOn: string,
  exportId?: string): Promise<ReportExport> {
  const [d] = await c.tx.query<DefRow>(`SELECT id, name, spec, status
    FROM report_definitions WHERE company_id = $1 AND id = $2`,
  [c.companyId, defId]);
  if (d === undefined) throw new ApiError("NOT_FOUND");
  if (d.status === "archived") throw new ApiError("DEFINITION_ARCHIVED");
  const result = await computeReport(c.tx, c.deps, c.companyId, d.spec);
  const bytes = await render(result, d.name, format, c.deps.now());
  const id = exportId ?? c.deps.newId();
  const fileName = `report-${runOn}-${id.slice(0, 8)}.${format}`;
  const file = await storeGeneratedFile(c.tx, c.deps, c.companyId,
    c.userId, fileName, format === "csv" ? "text/csv" : "application/pdf",
    bytes, `report-export:${id}`);
  const at = c.deps.now().toISOString();
  await c.tx.query(`INSERT INTO report_exports (id, company_id,
      definition_id, schedule_id, run_on, format, file_id, row_count,
      created_by, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9,
      $10) ON CONFLICT (id) DO UPDATE SET file_id = EXCLUDED.file_id,
      row_count = EXCLUDED.row_count`, [id, c.companyId, defId, scheduleId,
    runOn, format, file.id, result.rows.length, c.userId, at]);
  await ownerAudit(c.tx, { companyId: c.companyId, at, actorUserId: c.userId,
    action: "report.exported", entityType: "report-export", entityId: id,
    data: { definitionId: defId, format, rowCount: result.rows.length } });
  return { id, definitionId: defId, scheduleId, format, fileName,
    rowCount: result.rows.length, createdBy: c.userId, createdAt: at };
}
