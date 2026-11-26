import type { VatReturn, VatReturnInputs } from "@payroll/contract";
import { vatPeriods, vatReturnDue, type VatPeriod } from "@payroll/engine";
import type { Db } from "../db/db";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { dubaiDate } from "../time/dubai";
import { auditOf, vatAudit } from "./audit";
import { requireVatProfile, type VatProfile } from "./profile";
import {
  DEFAULT_INPUTS,
  evaluate,
  isStale,
  loadReturnRow,
  toVatReturn,
  type Evaluated,
  type ReturnRow,
} from "./return-eval";

type Ctx = ReqCtx<unknown, unknown, unknown, unknown>;

/** The calendar period starting on `start`, else 422. */
export function periodOf(p: VatProfile, start: string): VatPeriod {
  const [found] = vatPeriods(p.firstPeriodStart, p.periodMonths, start,
    start);
  if (found === undefined || found.start !== start) {
    throw new ApiError("PERIOD_NOT_FOUND");
  }
  return found;
}

/** No other filed return may cover any day of the period. */
async function assertNoFiledOverlap(tx: Db, companyId: string,
  period: VatPeriod): Promise<void> {
  const [overlap] = await tx.query(
    `SELECT 1 FROM vat_returns WHERE company_id = $1
     AND status = 'marked-filed' AND period_start <> $2
     AND period_start <= $3 AND period_end >= $2`,
    [companyId, period.start, period.end]);
  if (overlap !== undefined) throw new ApiError("PERIOD_OVERLAPS_FILED");
}

async function checkComputable(tx: Db, companyId: string,
  period: VatPeriod, today: string): Promise<ReturnRow | null> {
  if (period.end >= today) throw new ApiError("PERIOD_IN_FUTURE");
  await assertNoFiledOverlap(tx, companyId, period);
  const [row] = await tx.query<ReturnRow>(
    `SELECT * FROM vat_returns WHERE company_id = $1
     AND period_start = $2 FOR UPDATE`, [companyId, period.start]);
  if (row?.status === "marked-filed") throw new ApiError("RETURN_FILED");
  return row ?? null;
}

async function store(ctx: Ctx, row: ReturnRow | null, period: VatPeriod,
  dueDate: string, inputs: VatReturnInputs, e: Evaluated,
  who: VatProfile): Promise<string> {
  const c = ctx.tenant!.companyId;
  const at = ctx.deps.now().toISOString();
  const json = [JSON.stringify(inputs), JSON.stringify(e.result),
    JSON.stringify(e.docIds), e.hash, who.trn, who.legalName];
  if (row !== null) {
    await ctx.tx.query(`UPDATE vat_returns SET version = version + 1,
      due_date = $3, inputs = $4, result = $5, document_ids = $6,
      snapshot_hash = $7, trn = $8, legal_name = $9, updated_at = $10,
      period_end = $11 WHERE company_id = $1 AND id = $2`,
    [c, row.id, dueDate, ...json, at, period.end]);
    return row.id;
  }
  const id = ctx.deps.newId();
  await ctx.tx.query(`INSERT INTO vat_returns (id, company_id,
      period_start, period_end, due_date, status, version, inputs, result,
      document_ids, snapshot_hash, trn, legal_name, created_at, updated_at)
    VALUES ($1, $2, $3, $4, $5, 'draft', 1, $6, $7, $8, $9, $10, $11,
      $12, $12)`,
  [id, c, period.start, period.end, dueDate, ...json, at]);
  return id;
}

/** Works the period out and stores the draft (version + 1). */
async function recompute(ctx: Ctx, profile: VatProfile,
  period: VatPeriod, row: ReturnRow | null, inputs: VatReturnInputs)
  : Promise<VatReturn> {
  const c = ctx.tenant!.companyId;
  const due = vatReturnDue(period.end, profile.holidays).value.dueDate;
  const e = await evaluate(ctx.tx, c, period, inputs);
  const id = await store(ctx, row, period, due, inputs, e, profile);
  const saved = await loadReturnRow(ctx.tx, c, id);
  await vatAudit(ctx.tx, auditOf(ctx, "vat.return.computed", "vat-return",
    id, { periodStart: period.start, version: saved.version,
      documentCount: e.docIds.length }));
  return toVatReturn(saved);
}

/** POST /v1/vat/returns: creates or recomputes the period's draft. */
export async function computeReturn(ctx: ReqCtx<{ periodStart: string }>)
  : Promise<VatReturn> {
  const c = ctx.tenant!.companyId;
  const profile = await requireVatProfile(ctx.tx, c, true);
  const period = periodOf(profile, ctx.body.periodStart);
  const row = await checkComputable(ctx.tx, c, period,
    dubaiDate(ctx.deps.now()));
  return recompute(ctx, profile, period, row, row?.inputs ??
    DEFAULT_INPUTS);
}

/** The draft, locked after the profile; a filed return is final. */
async function draftOf(ctx: Ctx, id: string) {
  const c = ctx.tenant!.companyId;
  const row = await loadReturnRow(ctx.tx, c, id);
  const profile = await requireVatProfile(ctx.tx, c, true);
  const locked = await loadReturnRow(ctx.tx, c, row.id, true);
  if (locked.status === "marked-filed") throw new ApiError("RETURN_FILED");
  return { profile, row: locked, period: { start: locked.period_start,
    end: locked.period_end } };
}

/**
 * The stored period must still be a period of the profile's calendar
 * (review I6): else the draft is stale and is computed again.
 */
function assertCalendar(profile: VatProfile, row: ReturnRow): void {
  if (periodOf(profile, row.period_start).end !== row.period_end) {
    throw new ApiError("RETURN_STALE");
  }
}

export async function putInputs(ctx: ReqCtx<VatReturnInputs, unknown,
  { id: string }>): Promise<VatReturn> {
  const { profile, row, period } = await draftOf(ctx, ctx.params.id);
  assertCalendar(profile, row);
  return recompute(ctx, profile, period, row, ctx.body);
}

function checkFiledOn(filedOn: string, row: ReturnRow, today: string) {
  if (filedOn <= row.period_end || filedOn > today) {
    throw new ApiError("VALIDATION_FAILED", "filedOn is after the " +
      "period and not in the future", { fields: ["body.filedOn"] });
  }
}

/**
 * Owner with MFA, by hand after filing on EmaraTax: the documents
 * must still hash as computed (else RETURN_STALE) and the return be
 * complete (else RETURN_INCOMPLETE).
 */
export async function markFiled(ctx: ReqCtx<{ filedOn: string;
  ftaReference: string }, unknown, { id: string }>): Promise<VatReturn> {
  const c = ctx.tenant!.companyId;
  const { profile, row, period } = await draftOf(ctx, ctx.params.id);
  await assertNoFiledOverlap(ctx.tx, c, period);
  assertCalendar(profile, row);
  checkFiledOn(ctx.body.filedOn, row, dubaiDate(ctx.deps.now()));
  const now = await evaluate(ctx.tx, c, period, row.inputs);
  if (now.hash !== row.snapshot_hash) throw new ApiError("RETURN_STALE");
  if (row.result.completeness !== "complete") {
    throw new ApiError("RETURN_INCOMPLETE");
  }
  const at = ctx.deps.now().toISOString();
  await ctx.tx.query(`UPDATE vat_returns SET status = 'marked-filed',
      filed_on = $3, fta_reference = $4, marked_by = $5, marked_at = $6,
      updated_at = $6 WHERE company_id = $1 AND id = $2`,
  [c, row.id, ctx.body.filedOn, ctx.body.ftaReference, ctx.user!.id, at]);
  await vatAudit(ctx.tx, auditOf(ctx, "vat.return.filed", "vat-return",
    row.id, { periodStart: row.period_start }));
  return toVatReturn(await loadReturnRow(ctx.tx, c, row.id));
}

export async function getReturn(ctx: ReqCtx<unknown, unknown,
  { id: string }>): Promise<VatReturn> {
  const c = ctx.tenant!.companyId;
  const row = await loadReturnRow(ctx.tx, c, ctx.params.id);
  const profile = await requireVatProfile(ctx.tx, c);
  return toVatReturn(row, await isStale(ctx.tx, c, profile, row));
}
