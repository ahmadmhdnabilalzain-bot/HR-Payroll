import {
  MAX_FINDINGS,
  type ImportCounts,
  type ImportDryRun,
  type ImportFinding,
} from "@payroll/contract";
import { canonicalJson, sha256Hex } from "../audit/canonical";
import { FileReply, type ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import {
  importAudit,
  loadBatch,
  loadGrid,
  type BatchRow,
} from "./batches";
import { findingsCsv } from "./findings-csv";
import { loadRefs, type ImportRefs } from "./refs";
import { validateRows, type PlannedRow, type Validation } from "./validate";

type IdCtx = ReqCtx<unknown, unknown, { id: string }>;

/**
 * The hash a commit must match: the file, kind, mapping, each planned
 * row (its values hashed) and the version of every employee it touches.
 */
export function planHash(b: BatchRow, plan: PlannedRow[],
  refs: ImportRefs): string {
  const versions = new Map([...refs.employees.values()]
    .map((e) => [e.id, e.version]));
  const touched = [...new Set(plan.map((p) => p.entityId)
    .filter((x): x is string => x !== null && versions.has(x)))].sort();
  return sha256Hex(canonicalJson({ fileSha: b.sha256, kind: b.kind,
    mapping: b.mapping, rows: plan.map(({ values, components, ...p }) => ({
      ...p, values: sha256Hex(canonicalJson({ values,
        components: components ?? null })) })),
    versions: touched.map((id) => [id, versions.get(id)!]) }));
}

export function countsOf(v: Validation): ImportCounts {
  const n = (a: PlannedRow["action"]) =>
    v.plan.filter((p) => p.action === a).length;
  const s = (x: ImportFinding["severity"]) =>
    v.findings.filter((f) => f.severity === x).length;
  return { create: n("create"), update: n("update"), skip: n("skip"),
    error: s("error"), warning: s("warning") };
}

/** Re-reads the stored file and validates it against current data. */
export async function runValidation(ctx: ReqCtx, b: BatchRow) {
  const grid = await loadGrid(ctx, b);
  const mapping = b.mapping ?? {};
  const refs = await loadRefs(ctx, b.kind, grid, mapping);
  const v = validateRows(b.kind, grid, mapping, refs);
  return { grid, refs, v, hash: planHash(b, v.plan, refs) };
}

function checkValidatable(b: BatchRow): void {
  if (b.status === "uploaded") throw new ApiError("IMPORT_NOT_MAPPED",
    "Choose the columns first.");
  if (b.status !== "mapped" && b.status !== "validated") {
    throw new ApiError("IMPORT_NOT_EDITABLE");
  }
}

/** POST /v1/imports/{id}/validate: writes only the batch row. */
export async function validateImport(ctx: IdCtx): Promise<ImportDryRun> {
  const c = ctx.tenant!.companyId;
  const b = await loadBatch(ctx.tx, c, ctx.params.id, true);
  checkValidatable(b);
  const { v, hash } = await runValidation(ctx, b);
  const counts = countsOf(v);
  const clean = counts.error === 0;
  await ctx.tx.query(
    `UPDATE import_batches SET status = $3, plan_hash = $4, counts = $5,
       validated_at = $6 WHERE company_id = $1 AND id = $2`,
    [c, b.id, clean ? "validated" : "mapped", clean ? hash : null,
      JSON.stringify(counts), clean ? ctx.deps.now().toISOString() : null]);
  await importAudit(ctx, "import.validated", b.id, { batchId: b.id,
    errorCount: counts.error, warningCount: counts.warning });
  return { batchId: b.id, status: clean ? "validated" : "mapped",
    planHash: clean ? hash : null, counts,
    findings: v.findings.slice(0, MAX_FINDINGS),
    findingsTruncated: Math.max(0, v.findings.length - MAX_FINDINGS),
    rows: v.plan.map((p) => ({ row: p.row, action: p.action,
      entityKey: p.entityKey })) };
}

/** GET /v1/imports/{id}/findings: every finding as guarded CSV. */
export async function downloadFindings(ctx: IdCtx): Promise<FileReply> {
  const b = await loadBatch(ctx.tx, ctx.tenant!.companyId, ctx.params.id);
  checkValidatable(b);
  const { v } = await runValidation(ctx, b);
  return new FileReply(findingsCsv(v.findings),
    `import-findings-${b.id}.csv`);
}
