import type {
  Decision,
  Requisition,
  RequisitionClose,
  RequisitionCreate,
  RequisitionSign,
  RequisitionStatus,
} from "@payroll/contract";
import { assertDecidable } from "../approvals/assert-decidable";
import { auditFor } from "../audit/hr-audit";
import type { Db } from "../db/db";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { memberRole } from "../tasks/tasks";
import {
  assertNewPerson,
  assertSeat,
  chainOrDefault,
  seatsOf,
  waitingSeat,
} from "./requisition-chain";
import {
  extrasColumns,
  extrasView,
  type ExtrasRow,
} from "./requisition-extras";

type IdCtx<B = unknown> = ReqCtx<B, unknown, { id: string }>;

export interface ReqRow extends Partial<ExtrasRow> {
  id: string; title: string; title_ar: string | null;
  department_id: string | null; hiring_manager_user_id: string | null;
  headcount: number; hired_count: number; status: RequisitionStatus;
  reason: string | null; requested_by: string; decided_by: string | null;
  decided_at: string | null; decision_note: string | null;
  created_at: string;
  signs?: RequisitionSign[];
}

const co = (ctx: ReqCtx) => ctx.tenant!.companyId;
const payroll = (ctx: ReqCtx) =>
  ctx.tenant!.role === "owner" || ctx.tenant!.role === "hr";

export function toRequisition(r: ReqRow, showPay = true): Requisition {
  const chain = chainOrDefault(r.chain);
  const signs = r.signs ?? [];
  return { id: r.id, title: r.title, titleAr: r.title_ar,
    departmentId: r.department_id,
    hiringManagerUserId: r.hiring_manager_user_id, headcount: r.headcount,
    hiredCount: r.hired_count, status: r.status, reason: r.reason,
    requestedBy: r.requested_by, decidedBy: r.decided_by,
    decidedAt: r.decided_at, decisionNote: r.decision_note,
    createdAt: r.created_at, ...extrasView(r, showPay), chain, signs,
    waitingFor: r.status === "pending-approval"
      ? waitingSeat(chain, signs) : null };
}

/** Owner and hr: all; others what they requested or hire for. */
export function canSeeRequisition(ctx: ReqCtx, r: ReqRow): boolean {
  const me = ctx.user!.id;
  return payroll(ctx) || r.requested_by === me ||
    r.hiring_manager_user_id === me;
}

export async function reqRow(tx: Db, companyId: string,
  id: string): Promise<ReqRow> {
  const [r] = await tx.query<ReqRow>(
    "SELECT * FROM requisitions WHERE company_id = $1 AND id = $2",
    [companyId, id]);
  if (r === undefined) throw new ApiError("NOT_FOUND");
  return r;
}

export async function visibleRequisition(ctx: IdCtx): Promise<ReqRow> {
  const r = await reqRow(ctx.tx, co(ctx), ctx.params.id);
  if (!canSeeRequisition(ctx, r)) throw new ApiError("NOT_FOUND");
  return r;
}

export async function listRequisitions(ctx: ReqCtx) {
  const rows = await ctx.tx.query<ReqRow>(
    `SELECT * FROM requisitions WHERE company_id = $1
     ORDER BY created_at DESC, id`, [co(ctx)]);
  return { items: rows.filter((r) => canSeeRequisition(ctx, r))
    .map((r) => toRequisition(r, payroll(ctx))) };
}

async function hiringManager(ctx: ReqCtx<RequisitionCreate>) {
  const asked = ctx.body.hiringManagerUserId;
  if (ctx.tenant!.role === "manager") {
    if (asked !== undefined && asked !== ctx.user!.id) {
      throw new ApiError("FORBIDDEN");
    }
    return ctx.user!.id;
  }
  if (asked === undefined) return null;
  const role = await memberRole(ctx.tx, co(ctx), asked);
  if (role === null || role === "employee") {
    throw new ApiError("ASSIGNEE_NOT_MEMBER", "The hiring manager must " +
      "be a member with role owner, hr or manager");
  }
  return asked;
}

async function checkDepartment(ctx: ReqCtx, id: string | undefined) {
  if (id === undefined) return;
  const rows = await ctx.tx.query(
    "SELECT 1 FROM departments WHERE company_id = $1 AND id = $2",
    [co(ctx), id]);
  if (rows.length === 0) {
    throw new ApiError("NOT_FOUND", "No such department",
      { fields: ["body.departmentId"] });
  }
}

/** The package is pay: only owner and hr may set it (as offers). */
function checkPay(ctx: ReqCtx<RequisitionCreate>) {
  if (ctx.body.package !== undefined && !payroll(ctx)) {
    throw new ApiError("FORBIDDEN", "Only owner and hr set the package",
      { fields: ["body.package"] });
  }
}

export async function createRequisition(ctx: ReqCtx<RequisitionCreate>) {
  const b = ctx.body;
  checkPay(ctx);
  const hm = await hiringManager(ctx);
  await checkDepartment(ctx, b.departmentId);
  const id = ctx.deps.newId();
  const x = extrasColumns(b);
  const cols = ["id", "company_id", "title", "title_ar", "department_id",
    "hiring_manager_user_id", "headcount", "status", "reason",
    "requested_by", "created_at", ...x.cols];
  const vals = [id, co(ctx), b.title, b.titleAr ?? null,
    b.departmentId ?? null, hm, b.headcount, "pending-approval",
    b.reason ?? null, ctx.user!.id, ctx.deps.now().toISOString(),
    ...x.vals];
  const marks = vals.map((_, i) => "$" + String(i + 1)).join(", ");
  await ctx.tx.query(
    `INSERT INTO requisitions (${cols.join(", ")}) VALUES (${marks})`,
    vals);
  await auditFor(ctx, "requisition", "requisition.created", id,
    { changed: x.fields, to: chainOrDefault(b.chain) });
  return toRequisition(await reqRow(ctx.tx, co(ctx), id), payroll(ctx));
}

/**
 * One step of the request's chain. A step needs every earlier step,
 * the seat's role (HR, Finance with its grant, the General Manager)
 * and a person who has not signed before. Declining at any seat ends
 * it; signing the last seat opens it.
 */
export async function decideRequisition(ctx: IdCtx<Decision>) {
  // Two signers at once: the second waits, then sees the new state.
  await ctx.tx.query(
    `SELECT 1 FROM requisitions WHERE company_id = $1 AND id = $2
     FOR UPDATE`, [co(ctx), ctx.params.id]);
  const r = await visibleRequisition(ctx);
  assertDecidable(ctx, { status: r.status, requestedBy: r.requested_by },
    { pending: "pending-approval", roles: ["owner", "hr"] });
  const chain = chainOrDefault(r.chain);
  const signs = r.signs ?? [];
  const seat = waitingSeat(chain, signs);
  if (seat === null) throw new ApiError("APPROVAL_NOT_PENDING");
  await assertSeat(ctx, seat);
  assertNewPerson(signs, ctx.user!.id);
  const at = ctx.deps.now().toISOString();
  const last = signs.length + 1 === seatsOf(chain).length;
  const mine = { seat, by: ctx.user!.id, at };
  if (!ctx.body.approve || last) {
    const status = ctx.body.approve ? "open" : "rejected";
    await ctx.tx.query(
      `UPDATE requisitions SET status = $3, decided_by = $4,
         decided_at = $5, decision_note = $6, signs = $7::jsonb
       WHERE company_id = $1 AND id = $2`,
      [co(ctx), r.id, status, ctx.user!.id, at, ctx.body.note ?? null,
        JSON.stringify(ctx.body.approve ? [...signs, mine] : signs)]);
    await auditFor(ctx, "requisition", ctx.body.approve
      ? "requisition.approved" : "requisition.rejected", r.id,
    { role: seat });
  } else {
    await ctx.tx.query(
      `UPDATE requisitions SET signs = $3::jsonb, decision_note = $4
       WHERE company_id = $1 AND id = $2`,
      [co(ctx), r.id, JSON.stringify([...signs, mine]),
        ctx.body.note ?? null]);
    await auditFor(ctx, "requisition", "requisition.signed", r.id,
      { role: seat });
  }
  return toRequisition(await reqRow(ctx.tx, co(ctx), r.id), payroll(ctx));
}

/** Requester, owner or hr; from pending or open only. */
export async function closeRequisition(ctx: IdCtx<RequisitionClose>) {
  const r = await visibleRequisition(ctx);
  if (!payroll(ctx) && r.requested_by !== ctx.user!.id) {
    throw new ApiError("FORBIDDEN");
  }
  if (r.status !== "pending-approval" && r.status !== "open") {
    throw new ApiError("REQUISITION_NOT_OPEN");
  }
  await ctx.tx.query(
    `UPDATE requisitions SET status = 'cancelled', close_reason = $3
     WHERE company_id = $1 AND id = $2`,
    [co(ctx), r.id, ctx.body.reason]);
  await auditFor(ctx, "requisition", "requisition.cancelled", r.id);
  return toRequisition(await reqRow(ctx.tx, co(ctx), r.id), payroll(ctx));
}
