import {
  CT_NOTE,
  TAX_NOT_ADVICE,
  type CtWorksheet,
  type CtWorksheetInputs,
  type CtWorksheetUpdate,
} from "@payroll/contract";
import {
  computeCorporateTax,
  EngineError,
  fils,
  parseAed,
  type CtInput,
  type Fils,
} from "@payroll/engine";
import { canonicalJson } from "../audit/canonical";
import { toMoney } from "../db/money";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { openJson, sealJson } from "../talent/seal";
import { auditOf, vatAudit } from "./audit";
import { parseSigned } from "./to-engine";

type Ctx = ReqCtx<unknown, unknown, unknown, unknown>;
const TABLE = "ct_worksheets";
const COLUMN = "inputs_enc";
/** The finalised result, sealed like the inputs (Ruling 14). */
const RESULT = "result_enc";

interface CtRow {
  id: string;
  period_start: string;
  period_end: string;
  status: CtWorksheet["status"];
  version: number;
  inputs_enc: string | null;
  result_enc: string | null;
}

const ZERO: CtWorksheetInputs = { accountingProfit: "0.00",
  adjustments: [], revenue: "0.00", sbr: { elected: false,
    revenueWithinThresholdInPriorPeriods: null,
    qualifyingFreeZoneOrMneMember: null }, sbrLastPeriodEndOverride: null };

function engineInput(start: string, end: string, i: CtWorksheetInputs)
  : CtInput {
  return { periodStart: start, periodEnd: end,
    accountingProfit: parseSigned(i.accountingProfit),
    adjustments: i.adjustments.map((a) => ({ label: a.label,
      amount: parseAed(a.amount), effect: a.effect })),
    revenue: parseAed(i.revenue), sbr: i.sbr,
    ...(i.sbrLastPeriodEndOverride === null ? {} : { overrides: {
      sbrLastPeriodEnd: i.sbrLastPeriodEndOverride } }) };
}

const m = (f: Fils) => toMoney(fils(f));

function resultOf(r: CtRow, i: CtWorksheetInputs): CtWorksheet["result"] {
  const t = computeCorporateTax(engineInput(r.period_start, r.period_end,
    i));
  const v = t.value;
  const rules = new Map(t.trace.flatMap((l) => l.rules).map((x) =>
    [x.key, { key: x.key, value: x.value === "null" ? null : x.value,
      status: x.status, overridden: x.overridden }]));
  return { taxableIncome: m(v.taxableIncome), periodLoss: m(v.periodLoss),
    zeroBandPortion: m(v.zeroBandPortion),
    mainBandPortion: m(v.mainBandPortion),
    taxBeforeRelief: m(v.taxBeforeRelief), sbrStatus: v.sbr.status,
    sbrReasons: v.sbr.reasons, taxAfterRelief: v.taxAfterRelief === null
      ? null : m(v.taxAfterRelief), dueDate: v.dueDate,
    notComputed: v.notComputed, rules: [...rules.values()] };
}

async function view(ctx: Ctx, r: CtRow): Promise<CtWorksheet> {
  const inputs = r.inputs_enc === null ? null
    : await openJson<CtWorksheetInputs>(ctx, TABLE, COLUMN, r.id,
      r.inputs_enc);
  return { id: r.id, periodStart: r.period_start, periodEnd: r.period_end,
    status: r.status, version: r.version, inputs,
    result: r.status === "final" ? await openJson<CtWorksheet["result"]>(
      ctx, TABLE, RESULT, r.id, r.result_enc!)
      : inputs === null ? null : resultOf(r, inputs), note: CT_NOTE,
    disclaimer: TAX_NOT_ADVICE };
}

async function loadRow(ctx: Ctx, id: string, lock = false) {
  const [r] = await ctx.tx.query<CtRow>(
    `SELECT * FROM ct_worksheets WHERE company_id = $1 AND id = $2
     ${lock ? "FOR UPDATE" : ""}`, [ctx.tenant!.companyId, id]);
  if (r === undefined) throw new ApiError("NOT_FOUND");
  return r;
}

export async function listCt(ctx: Ctx) {
  const rows = await ctx.tx.query<CtRow>(
    `SELECT * FROM ct_worksheets WHERE company_id = $1
     ORDER BY period_start`, [ctx.tenant!.companyId]);
  const items: CtWorksheet[] = [];
  for (const r of rows) items.push(await view(ctx, r));
  return { items };
}

export async function getCt(ctx: ReqCtx<unknown, unknown, { id: string }>) {
  return view(ctx, await loadRow(ctx, ctx.params.id));
}

/** The engine checks the period (length, pack on the end date). */
function checkPeriod(start: string, end: string): void {
  try {
    computeCorporateTax(engineInput(start, end, ZERO));
  } catch (e) {
    if (e instanceof EngineError) throw new ApiError("CT_PERIOD_INVALID");
    throw e;
  }
}

/**
 * One worksheet per stretch of time (review M11). The company row is
 * locked first, so two creates never both pass the check.
 */
async function refuseOverlap(ctx: Ctx, start: string, end: string) {
  const c = ctx.tenant!.companyId;
  await ctx.tx.query("SELECT 1 FROM companies WHERE id = $1 FOR UPDATE",
    [c]);
  const [o] = await ctx.tx.query(`SELECT 1 FROM ct_worksheets
    WHERE company_id = $1 AND period_start <= $3 AND period_end >= $2
    AND period_start <> $2`, [c, start, end]);
  if (o !== undefined) throw new ApiError("CT_PERIOD_OVERLAP");
}

export async function createCt(ctx: ReqCtx<{ periodStart: string;
  periodEnd: string }>): Promise<CtWorksheet> {
  const { periodStart, periodEnd } = ctx.body;
  checkPeriod(periodStart, periodEnd);
  await refuseOverlap(ctx, periodStart, periodEnd);
  const id = ctx.deps.newId();
  const at = ctx.deps.now().toISOString();
  const done = await ctx.tx.query(`INSERT INTO ct_worksheets (id,
      company_id, period_start, period_end, status, version, created_by,
      created_at, updated_at)
    VALUES ($1, $2, $3, $4, 'draft', 0, $5, $6, $6)
    ON CONFLICT (company_id, period_start) DO NOTHING RETURNING id`,
  [id, ctx.tenant!.companyId, periodStart, periodEnd, ctx.user!.id, at]);
  if (done.length === 0) throw new ApiError("CT_PERIOD_TAKEN");
  await vatAudit(ctx.tx, auditOf(ctx, "ct.worksheet.created",
    "ct-worksheet", id, {}));
  return getCt({ ...ctx, params: { id } });
}

function changedKeys(before: CtWorksheetInputs | null,
  after: CtWorksheetInputs): string[] {
  return (Object.keys(after) as (keyof CtWorksheetInputs)[]).filter((k) =>
    before === null || canonicalJson(before[k]) !== canonicalJson(after[k]))
    .sort();
}

/** Inputs sealed; optimistic version; a final worksheet is fixed. */
export async function updateCt(ctx: ReqCtx<CtWorksheetUpdate, unknown,
  { id: string }>): Promise<CtWorksheet> {
  const r = await loadRow(ctx, ctx.params.id, true);
  if (r.status === "final") throw new ApiError("CT_FINAL");
  if (r.version !== ctx.body.expectedVersion) {
    throw new ApiError("CT_VERSION_CONFLICT");
  }
  const before = r.inputs_enc === null ? null : await openJson<
    CtWorksheetInputs>(ctx, TABLE, COLUMN, r.id, r.inputs_enc);
  resultOf(r, ctx.body.inputs);
  const sealed = await sealJson(ctx, TABLE, COLUMN, r.id, ctx.body.inputs);
  await ctx.tx.query(`UPDATE ct_worksheets SET inputs_enc = $3,
      version = version + 1, updated_at = $4
    WHERE company_id = $1 AND id = $2`, [ctx.tenant!.companyId, r.id,
    sealed, ctx.deps.now().toISOString()]);
  await vatAudit(ctx.tx, auditOf(ctx, "ct.worksheet.updated",
    "ct-worksheet", r.id, { version: r.version + 1,
      changed: changedKeys(before, ctx.body.inputs) }));
  return getCt(ctx);
}

/** Owner with MFA; needs inputs. */
export async function finaliseCt(ctx: ReqCtx<unknown, unknown,
  { id: string }>): Promise<CtWorksheet> {
  const r = await loadRow(ctx, ctx.params.id, true);
  if (r.status === "final") throw new ApiError("CT_FINAL");
  if (r.inputs_enc === null) throw new ApiError("CT_NO_INPUTS");
  const inputs = await openJson<CtWorksheetInputs>(ctx, TABLE, COLUMN,
    r.id, r.inputs_enc);
  // The finalised figures are stored: a later pack or engine change
  // never alters a worksheet the owner finalised (review I5).
  await ctx.tx.query(`UPDATE ct_worksheets SET status = 'final',
      result_enc = $4, updated_at = $3 WHERE company_id = $1 AND id = $2`,
  [ctx.tenant!.companyId, r.id, ctx.deps.now().toISOString(),
    await sealJson(ctx, TABLE, RESULT, r.id, resultOf(r, inputs))]);
  await vatAudit(ctx.tx, auditOf(ctx, "ct.worksheet.finalised",
    "ct-worksheet", r.id, {}));
  return getCt(ctx);
}
