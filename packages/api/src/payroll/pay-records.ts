import type {
  PayDeduction,
  PayDeductionCreate,
  PayDeductionQuery,
  PayTerms,
  PayTermsUpdate,
} from "@payroll/contract";
import {
  DEFAULT_PAYROLL_PACKS,
  fils,
  loadPayrollParams,
  selectPack,
} from "@payroll/engine";
import { appendAudit } from "../audit/audit";
import type { Db } from "../db/db";
import { parseAed, toMoney } from "../db/money";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { sealerFor } from "../people/employees";
import { amountOpener, sealAmounts, type OpenAmounts }
  from "./deduction-seal";
import {
  originationKindOf,
  queueOrigination,
} from "../ledger/staff-origination";
import { dubaiDate } from "../time/dubai";

/**
 * The stored records a pay run computes from beyond salary, leave and
 * time (LEDGER 24av): a person's pay terms, and deductions and loans.
 * Owner and HR only (the route's roles). Every write is audited with
 * field names and counts, never an amount.
 */
type IdCtx = ReqCtx<unknown, unknown, { id: string }>;
const co = (ctx: ReqCtx<unknown, unknown, unknown>) =>
  ctx.tenant!.companyId;

async function requireEmployee(tx: Db, companyId: string, id: string) {
  const r = await tx.query("SELECT 1 FROM employees WHERE company_id = $1 " +
    "AND id = $2", [companyId, id]);
  if (r.length === 0) throw new ApiError("NOT_FOUND");
}

interface TermsRow { employee_id: string; probation_end_date: string | null;
  normal_hours_per_day: number; shift_worker: boolean; updated_at: string }

const termsView = (r: TermsRow): PayTerms => ({ employeeId: r.employee_id,
  probationEndDate: r.probation_end_date,
  normalHoursPerDay: r.normal_hours_per_day, shiftWorker: r.shift_worker,
  updatedAt: r.updated_at });

const TERMS = `SELECT employee_id, probation_end_date,
  normal_hours_per_day, shift_worker, updated_at FROM employee_pay_terms
  WHERE company_id = $1 AND employee_id = $2`;

export async function getPayTerms(ctx: IdCtx): Promise<PayTerms> {
  const [r] = await ctx.tx.query<TermsRow>(TERMS,
    [co(ctx), ctx.params.id]);
  if (r === undefined) throw new ApiError("NOT_FOUND");
  return termsView(r);
}

export async function putPayTerms(ctx: ReqCtx<PayTermsUpdate, unknown,
  { id: string }>): Promise<PayTerms> {
  const { tx, body } = ctx;
  const c = co(ctx);
  await requireEmployee(tx, c, ctx.params.id);
  // The engine's own ceiling on a normal day, so a value it would
  // refuse at the run is refused here, where it is entered.
  const max = loadPayrollParams(selectPack(DEFAULT_PAYROLL_PACKS.payroll,
    ctx.deps.now().toISOString().slice(0, 10)), undefined)
    .maxNormalHoursPerDay.v;
  if (BigInt(body.normalHoursPerDay) > max) {
    throw new ApiError("VALIDATION_FAILED", "normal hours a day are " +
      `above the rule's limit of ${max}`, { field: "normalHoursPerDay" });
  }
  const [before] = await tx.query<TermsRow>(TERMS, [c, ctx.params.id]);
  const at = ctx.deps.now().toISOString();
  await tx.query(
    `INSERT INTO employee_pay_terms (company_id, employee_id,
       probation_end_date, normal_hours_per_day, shift_worker, updated_by,
       updated_at) VALUES ($1, $2, $3, $4, $5, $6, $7)
     ON CONFLICT (company_id, employee_id) DO UPDATE SET
       probation_end_date = EXCLUDED.probation_end_date,
       normal_hours_per_day = EXCLUDED.normal_hours_per_day,
       shift_worker = EXCLUDED.shift_worker,
       updated_by = EXCLUDED.updated_by, updated_at = EXCLUDED.updated_at`,
    [c, ctx.params.id, body.probationEndDate, body.normalHoursPerDay,
      body.shiftWorker, ctx.user!.id, at]);
  const changed = [
    ...(before?.probation_end_date !== body.probationEndDate
      ? ["probationEndDate"] : []),
    ...(before?.normal_hours_per_day !== body.normalHoursPerDay
      ? ["normalHoursPerDay"] : []),
    ...(before?.shift_worker !== body.shiftWorker ? ["shiftWorker"] : [])];
  await appendAudit(tx, { companyId: c, at, actorUserId: ctx.user!.id,
    action: "employee.pay-terms.updated", entityType: "employee",
    entityId: ctx.params.id, data: { changed } });
  return termsView((await tx.query<TermsRow>(TERMS,
    [c, ctx.params.id]))[0]!);
}

interface DedRow { id: string; employee_id: string; kind: string;
  ref: string; amount_fils: bigint | null; instalment_fils: bigint | null;
  amount_enc: string | null; instalment_enc: string | null;
  consent_on_file: boolean; status: "open" | "cancelled";
  created_by: string; created_at: string; cancelled_at: string | null;
  taken: bigint }

const DED = `SELECT d.id, d.employee_id, d.kind, d.ref, d.amount_fils,
    d.instalment_fils, d.amount_enc, d.instalment_enc, d.consent_on_file,
    d.status, d.created_by,
    d.created_at, d.cancelled_at,
    coalesce((SELECT sum(t.taken_fils) FROM pay_deduction_takes t
      WHERE t.company_id = d.company_id AND t.deduction_id = d.id),
    0)::bigint AS taken
  FROM pay_deductions d`;

function dedView(r: DedRow, open: OpenAmounts): PayDeduction {
  const a = open(r);
  const amount = a.amount;
  const taken = BigInt(r.taken);
  return { id: r.id, employeeId: r.employee_id,
    kind: r.kind as PayDeduction["kind"], ref: r.ref,
    amount: toMoney(fils(amount)),
    instalment: a.instalment === null ? null
      : toMoney(fils(a.instalment)),
    consentOnFile: r.consent_on_file, status: r.status,
    taken: toMoney(fils(taken)),
    remaining: toMoney(fils(amount > taken ? amount - taken : 0n)),
    createdBy: r.created_by, createdAt: r.created_at,
    cancelledAt: r.cancelled_at };
}

async function loadDeduction(tx: Db, companyId: string, id: string) {
  const [r] = await tx.query<DedRow>(`${DED} WHERE d.company_id = $1 AND
    d.id = $2`, [companyId, id]);
  if (r === undefined) throw new ApiError("NOT_FOUND");
  return r;
}

export async function listPayDeductions(ctx: ReqCtx<unknown,
  PayDeductionQuery>): Promise<{ items: PayDeduction[] }> {
  const q = ctx.query;
  const rows = await ctx.tx.query<DedRow>(`${DED}
    WHERE d.company_id = $1
      AND ($2::uuid IS NULL OR d.employee_id = $2::uuid)
      AND ($3::text IS NULL OR d.status = $3::text)
    ORDER BY d.created_at DESC, d.id`,
  [co(ctx), q.employeeId ?? null, q.status ?? null]);
  const open = await amountOpener(ctx.tx, ctx.deps, co(ctx));
  return { items: rows.map((r) => dedView(r, open)) };
}

export async function createPayDeduction(ctx: ReqCtx<PayDeductionCreate>)
  : Promise<PayDeduction> {
  const { tx, body } = ctx;
  const c = co(ctx);
  await requireEmployee(tx, c, body.employeeId);
  const taken = await tx.query("SELECT 1 FROM pay_deductions WHERE " +
    "company_id = $1 AND employee_id = $2 AND ref = $3",
  [c, body.employeeId, body.ref]);
  if (taken.length > 0) {
    throw new ApiError("VALIDATION_FAILED", "this person already has a " +
      "deduction with this reference", { field: "ref" });
  }
  const id = ctx.deps.newId();
  const at = ctx.deps.now().toISOString();
  // The amount and the instalment are stored sealed, never in clear.
  const sealed = sealAmounts(
    await sealerFor(tx, ctx.deps, c, "pay_deductions"), id,
    parseAed(body.amount),
    body.instalment === undefined ? null : parseAed(body.instalment));
  await tx.query(
    `INSERT INTO pay_deductions (id, company_id, employee_id, kind, ref,
       amount_enc, instalment_enc, consent_on_file, status, created_by,
       created_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'open', $9, $10)`,
    [id, c, body.employeeId, body.kind, body.ref, sealed.amount_enc,
      sealed.instalment_enc, body.consentOnFile, ctx.user!.id, at]);
  await appendAudit(tx, { companyId: c, at, actorUserId: ctx.user!.id,
    action: "pay-deduction.created", entityType: "pay-deduction",
    entityId: id, data: { employeeId: body.employeeId, kind: body.kind,
      consentOnFile: body.consentOnFile } });
  // A loan paid out or a charge booked debits what staff owe (the run
  // credits it as it takes instalments); queued in this transaction.
  const origin = originationKindOf(body.kind);
  if (origin !== null) {
    await queueOrigination(tx, ctx.deps, c, { kind: origin,
      sourceType: "pay-deduction", sourceId: id,
      amount: parseAed(body.amount), date: dubaiDate(new Date(at)),
      by: ctx.user!.id }, at);
  }
  return dedView(await loadDeduction(tx, c, id),
    await amountOpener(tx, ctx.deps, c));
}

/** Stops further takes; what was taken stays on record. */
export async function cancelPayDeduction(ctx: IdCtx): Promise<PayDeduction> {
  const { tx } = ctx;
  const c = co(ctx);
  const d = await loadDeduction(tx, c, ctx.params.id);
  if (d.status !== "open") {
    throw new ApiError("VALIDATION_FAILED", "this deduction is already " +
      "cancelled", { field: "status" });
  }
  const at = ctx.deps.now().toISOString();
  await tx.query(`UPDATE pay_deductions SET status = 'cancelled',
    cancelled_by = $3, cancelled_at = $4 WHERE company_id = $1 AND id = $2`,
  [c, d.id, ctx.user!.id, at]);
  await appendAudit(tx, { companyId: c, at, actorUserId: ctx.user!.id,
    action: "pay-deduction.cancelled", entityType: "pay-deduction",
    entityId: d.id, data: { employeeId: d.employee_id, kind: d.kind } });
  return dedView(await loadDeduction(tx, c, d.id),
    await amountOpener(tx, ctx.deps, c));
}
