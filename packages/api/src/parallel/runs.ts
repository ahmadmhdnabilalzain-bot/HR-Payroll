import {
  MATCH_RATE_STATEMENT,
  type EmployeeComparison,
  type ParallelRun,
  type ParallelRunCreate,
  type ParallelRunSummary,
} from "@payroll/contract";
import { DEFAULT_PAYROLL_PACKS, selectPack } from "@payroll/engine";
import { assistAudit } from "../assist/audit";
import { companyKey } from "../files/files";
import { FileReply, type ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { loadBatch, loadGrid, type BatchRow } from "../import/batches";
import { periodBounds } from "../leave/days";
import { listEmployees, type EmployeeRow } from "../people/employees";
import { parallelCsv } from "./report-csv";
import {
  compareOne,
  measure,
  notCompared,
  theirRow,
  type RunOpts,
} from "./rows";

type IdCtx = ReqCtx<unknown, unknown, { id: string }>;
const REQUIRED = ["employeeNumber", "gross", "net"];
const aad = (c: string, id: string) => `${c}:parallel_runs:result:${id}`;

function checkBatch(b: BatchRow): void {
  if (b.kind !== "payroll-results") {
    throw new ApiError("IMPORT_KIND_MISMATCH",
      "Choose an import of payroll results.");
  }
  const missing = REQUIRED.filter((k) => b.mapping?.[k] === undefined);
  if (missing.length > 0) {
    throw new ApiError("IMPORT_MAPPING_INCOMPLETE", undefined, { missing });
  }
}

const active = (e: EmployeeRow, o: RunOpts) => {
  const { first, last } = periodBounds(o.period);
  return e.joiningDate <= last &&
    (e.lastWorkingDate === null || e.lastWorkingDate >= first);
};

async function compareAll(ctx: ReqCtx, b: BatchRow, o: RunOpts) {
  const c = ctx.tenant!.companyId;
  const grid = await loadGrid(ctx, b);
  const staff = await listEmployees(ctx.tx, ctx.deps, c, ctx.tenant!);
  const byNumber = new Map(staff.map((e) => [e.number, e]));
  const out: EmployeeComparison[] = [];
  const notComputed = new Set<string>();
  const seen = new Set<string>();
  for (const r of grid.rows) {
    const t = theirRow(r, b.mapping!);
    const number = r.cells[b.mapping!.employeeNumber!] ?? "";
    const e = byNumber.get(number) ?? null;
    if (t === null || seen.has(number)) {
      out.push(notCompared(number, e, "ROW_INVALID"));
    } else if (e === null) {
      out.push(notCompared(number, null, "EMPLOYEE_NOT_FOUND"));
    } else {
      const one = await compareOne(ctx.tx, c, e, t, o);
      one.notComputed.forEach((x) => notComputed.add(x));
      out.push(one.c);
    }
    seen.add(number);
  }
  for (const e of staff.filter((x) => active(x, o) && !seen.has(x.number))) {
    out.push(notCompared(e.number, e, "MISSING_FROM_FILE"));
  }
  return { rows: grid.rows.length, out, notComputed: [...notComputed] };
}

function packsFor(o: RunOpts) {
  const on = periodBounds(o.period).first;
  return [selectPack(DEFAULT_PAYROLL_PACKS.payroll, on),
    selectPack(DEFAULT_PAYROLL_PACKS.gpssa, on)]
    .map((p) => ({ id: p.id, version: p.version }));
}

/**
 * POST /v1/parallel-runs: the customer's payroll results against our
 * engine, line by line. Measures, never promises (Ruling 11); writes
 * only the run (never a pay run or payslip).
 */
export async function createParallelRun(ctx: ReqCtx<ParallelRunCreate>)
  : Promise<ParallelRun> {
  const c = ctx.tenant!.companyId;
  const b = await loadBatch(ctx.tx, c, ctx.body.importId);
  checkBatch(b);
  const o: RunOpts = { period: ctx.body.period,
    hours: ctx.body.normalHoursPerDay,
    toleranceFils: ctx.body.roundingToleranceFils };
  const all = await compareAll(ctx, b, o);
  const id = ctx.deps.newId();
  const run: ParallelRun = { id, importId: b.id, period: o.period,
    createdBy: ctx.user!.id, createdAt: ctx.deps.now().toISOString(),
    measured: measure(all.rows, all.out), statement: MATCH_RATE_STATEMENT,
    employees: all.out, notComputed: all.notComputed, packs: packsFor(o) };
  const sealed = (await companyKey(ctx)).encrypt(aad(c, id),
    JSON.stringify(run));
  await ctx.tx.query(
    `INSERT INTO parallel_runs (id, company_id, import_id, year, month,
       measured, result_enc, created_by, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
    [id, c, b.id, o.period.year, o.period.month,
      JSON.stringify(run.measured), sealed, run.createdBy, run.createdAt]);
  await assistAudit(ctx.tx, { companyId: c, at: run.createdAt,
    actorUserId: ctx.user!.id, action: "parallel-run.created",
    entityType: "parallel-run", entityId: id, data: { parallelRunId: id,
      comparedCount: run.measured.compared,
      matchedCount: run.measured.matched,
      notComparedCount: run.measured.notCompared } });
  return run;
}

async function loadRun(ctx: IdCtx): Promise<ParallelRun> {
  const c = ctx.tenant!.companyId;
  const [r] = await ctx.tx.query<{ result_enc: string }>(
    "SELECT result_enc FROM parallel_runs WHERE company_id = $1 AND id = $2",
    [c, ctx.params.id]);
  if (r === undefined) throw new ApiError("NOT_FOUND");
  const key = await companyKey(ctx);
  return JSON.parse(key.decrypt(aad(c, ctx.params.id), r.result_enc));
}

export const getParallelRun = loadRun;

export async function listParallelRuns(ctx: ReqCtx)
  : Promise<{ items: ParallelRunSummary[] }> {
  const rows = await ctx.tx.query<{ id: string }>(
    `SELECT id FROM parallel_runs WHERE company_id = $1
     ORDER BY created_at DESC, id`, [ctx.tenant!.companyId]);
  const items: ParallelRunSummary[] = [];
  for (const r of rows) {
    const { employees: _e, ...s } = await loadRun({ ...ctx,
      params: { id: r.id } } as IdCtx);
    items.push(s);
  }
  return { items };
}

export async function downloadParallelRun(ctx: IdCtx): Promise<FileReply> {
  const run = await loadRun(ctx);
  return new FileReply(parallelCsv(run), `parallel-run-${run.id}.csv`);
}
