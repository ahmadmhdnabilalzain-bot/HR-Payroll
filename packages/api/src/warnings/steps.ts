import type {
  WarningLetterEdit,
  WarningRevokeInput,
  WarningSanctionInput,
  WarningStatementInput,
  WarningTextInput,
} from "@payroll/contract";
import { checkSanction } from "@payroll/engine";
import { auditFor } from "../audit/hr-audit";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { assertMayAct, co } from "./access";
import { addEvent, caseRow, type CaseRow } from "./case-rows";
import { fullCase, lockWarnings, todayOf } from "./cases";
import { loadWarningSettings } from "./settings";

type IdCtx<B = unknown> = ReqCtx<B, unknown, { id: string }>;

type Kind = Parameters<typeof addEvent>[4];

/** The case, locked, when this viewer may read it, else 404. */
async function locked(ctx: IdCtx, forPerson = false): Promise<CaseRow> {
  await lockWarnings(ctx);
  const r = await caseRow(ctx.tx, co(ctx), ctx.params.id, true);
  const own = ctx.tenant!.employeeId === r.employee_id;
  const staff = ctx.tenant!.role === "hr" || ctx.tenant!.role === "owner";
  const seen = staff || (ctx.tenant!.role === "employee" && own &&
    r.status !== "declined");
  if (!seen || (forPerson && !own && !staff)) {
    throw new ApiError("NOT_FOUND");
  }
  return r;
}

async function done(ctx: IdCtx, r: CaseRow, kind: Kind, action: string,
  extra: Record<string, string | number> = {}) {
  const at = ctx.deps.now().toISOString();
  await addEvent(ctx.tx, co(ctx), r.id, ctx.deps.newId, kind,
    todayOf(ctx), ctx.user!.id, at);
  await auditFor(ctx, "warning-case", action, r.id,
    { warningRef: r.reference, ...extra });
  return fullCase(ctx, r.id);
}

const needBooked = (r: CaseRow) => {
  if (r.status !== "booked") throw new ApiError("WARNING_NOT_BOOKED");
};

/** The person writes their statement, or HR writes it down for them. */
export async function recordWarningStatement(
  ctx: IdCtx<WarningStatementInput>) {
  const r = await locked(ctx, true);
  // The person writes their own, whatever seat they hold; HR (or the
  // owner, for a case about HR) writes it down for someone else.
  const mine = ctx.tenant!.employeeId === r.employee_id;
  if (!mine) {
    if (ctx.tenant!.role === "employee") throw new ApiError("FORBIDDEN");
    await assertMayAct(ctx, r.employee_id);
  }
  needBooked(r);
  await ctx.tx.query(
    `UPDATE warning_cases SET statement_text = $3, statement_on = $4,
       statement_by = $5, statement_for_person = $6
     WHERE company_id = $1 AND id = $2`,
    [co(ctx), r.id, ctx.body.text, todayOf(ctx), ctx.user!.id,
      mine ? false : ctx.body.forPerson ?? true]);
  return done(ctx, r, "statement", "warning.statement");
}

/** HR edits the letter (both languages) while it is booked. */
export async function editWarningLetter(ctx: IdCtx<WarningLetterEdit>) {
  const r = await locked(ctx);
  await assertMayAct(ctx, r.employee_id);
  needBooked(r);
  await ctx.tx.query(
    `UPDATE warning_cases SET letter_en = $3, letter_ar = $4,
       edited = true WHERE company_id = $1 AND id = $2`,
    [co(ctx), r.id, ctx.body.en, ctx.body.ar]);
  return done(ctx, r, "letter", "warning.letter-edited");
}

/**
 * Records a sanction as the case's outcome while it is booked. The
 * days are checked against the one number the repo can stand on (the
 * suspension maximum quoted from Art 39(1)(d)) or against the cap HR
 * entered; with no cap entered the check says Not computed and why.
 * No amount is worked out and nothing starts an exit.
 */
export async function setWarningSanction(
  ctx: IdCtx<WarningSanctionInput>) {
  const r = await locked(ctx);
  await assertMayAct(ctx, r.employee_id);
  needBooked(r);
  const b = ctx.body;
  const s = await loadWarningSettings(ctx.tx, co(ctx));
  if (b.kind !== "dismissal" && b.days === undefined) {
    throw new ApiError("VALIDATION_FAILED", undefined,
      { days: ["required for a deduction or a suspension"] });
  }
  const days = b.kind === "dismissal" ? null : b.days ?? null;
  const c = checkSanction(b.kind, days, s.deduction.cap);
  if (c.over) {
    throw new ApiError("WARNING_SANCTION_OVER_LIMIT", undefined,
      { limitDays: [String(c.limitDays)], source: [c.limitSource ?? ""] });
  }
  const at = ctx.deps.now().toISOString();
  await ctx.tx.query(
    `INSERT INTO warning_sanctions (id, company_id, case_id, kind, days,
       check_status, limit_days, limit_source, check_reason, note,
       entered_by, entered_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
     ON CONFLICT (company_id, case_id) DO UPDATE SET kind = $4,
       days = $5, check_status = $6, limit_days = $7, limit_source = $8,
       check_reason = $9, note = $10, entered_by = $11, entered_at = $12`,
    [ctx.deps.newId(), co(ctx), r.id, b.kind, days, c.status,
      c.limitDays, c.limitSource, c.reason, b.note ?? null,
      ctx.user!.id, at]);
  return done(ctx, r, "sanction", "warning.sanction-set",
    { sanctionKind: b.kind, checkStatus: c.status });
}

/** Sign off: refused until the statement is recorded. */
export async function issueWarningCase(ctx: IdCtx) {
  const r = await locked(ctx);
  await assertMayAct(ctx, r.employee_id);
  needBooked(r);
  if (r.statement_text === null) {
    throw new ApiError("WARNING_STATEMENT_REQUIRED");
  }
  await ctx.tx.query(
    `UPDATE warning_cases SET status = 'issued', issued_on = $3
     WHERE company_id = $1 AND id = $2`, [co(ctx), r.id, todayOf(ctx)]);
  return done(ctx, r, "issued", "warning.issued");
}

/** The person files one grievance against an issued letter. */
export async function fileWarningGrievance(ctx: IdCtx<WarningTextInput>) {
  const r = await locked(ctx, true);
  if (ctx.tenant!.employeeId !== r.employee_id) {
    throw new ApiError("FORBIDDEN");
  }
  if (r.status !== "issued") throw new ApiError("WARNING_NOT_ISSUED");
  if (r.grievance_text !== null) {
    throw new ApiError("WARNING_GRIEVANCE_EXISTS");
  }
  await ctx.tx.query(
    `UPDATE warning_cases SET grievance_text = $3, grievance_on = $4,
       grievance_by = $5 WHERE company_id = $1 AND id = $2`,
    [co(ctx), r.id, ctx.body.text, todayOf(ctx), ctx.user!.id]);
  return done(ctx, r, "grievance", "warning.grievance");
}

/** HR answers the grievance in writing, once. */
export async function answerWarningGrievance(ctx: IdCtx<WarningTextInput>) {
  const r = await locked(ctx);
  await assertMayAct(ctx, r.employee_id);
  if (r.status !== "issued") throw new ApiError("WARNING_NOT_ISSUED");
  if (r.grievance_text === null || r.outcome_text !== null) {
    throw new ApiError("WARNING_GRIEVANCE_NOT_OPEN");
  }
  await ctx.tx.query(
    `UPDATE warning_cases SET outcome_text = $3, outcome_on = $4,
       outcome_by = $5 WHERE company_id = $1 AND id = $2`,
    [co(ctx), r.id, ctx.body.text, todayOf(ctx), ctx.user!.id]);
  return done(ctx, r, "answered", "warning.answered");
}

/** HR takes an issued letter back, with a reason. It stays on file. */
export async function revokeWarningCase(ctx: IdCtx<WarningRevokeInput>) {
  const r = await locked(ctx);
  await assertMayAct(ctx, r.employee_id);
  if (r.status !== "issued") throw new ApiError("WARNING_NOT_ISSUED");
  await ctx.tx.query(
    `UPDATE warning_cases SET status = 'revoked', reason = $3
     WHERE company_id = $1 AND id = $2`,
    [co(ctx), r.id, ctx.body.reason]);
  return done(ctx, r, "revoked", "warning.revoked");
}
