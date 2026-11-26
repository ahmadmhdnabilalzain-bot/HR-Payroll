import type { ReviewAnswer, ReviewKind } from "@payroll/contract";
import { isoTimestamp } from "../db/db";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { co, found, type IdCtx } from "./ctx";
import { cycleRow, type CycleRow } from "./cycles";
import { personRefs } from "./people";
import {
  appraisalViewFor,
  summaryOf,
  whoIs,
  type AppraisalRecord,
  type ReviewRecord,
} from "./review-view";
import { sealer } from "./seal";

export interface AppraisalRow {
  id: string; cycle_id: string; employee_id: string;
  manager_employee_id: string | null; final_rating?: number | null;
}

interface ReviewRow {
  id: string; kind: ReviewKind; author_employee_id: string | null;
  status: "draft" | "submitted"; answers_enc: string;
  overall_rating: number | null; submitted_at: string | null;
}

export async function appraisalRow(ctx: ReqCtx, id: string)
  : Promise<AppraisalRow> {
  const [r] = await ctx.tx.query<AppraisalRow>(
    "SELECT * FROM appraisals WHERE company_id = $1 AND id = $2",
    [co(ctx), id]);
  return found(r);
}

/** Active nominee ids of an appraisal. */
export async function nomineeIds(ctx: ReqCtx, appraisalId: string) {
  const rows = await ctx.tx.query<{ peer_employee_id: string }>(
    `SELECT peer_employee_id FROM appraisal_peers WHERE company_id = $1
     AND appraisal_id = $2 AND status = 'active'
     ORDER BY peer_employee_id`, [co(ctx), appraisalId]);
  return rows.map((r) => r.peer_employee_id);
}

/** The decrypted record (reviews opened with the company key). */
export async function loadRecord(ctx: ReqCtx, a: AppraisalRow,
  cycle?: CycleRow): Promise<AppraisalRecord> {
  const c = cycle ?? await cycleRow(ctx.tx, co(ctx), a.cycle_id);
  const reviews = await ctx.tx.query<ReviewRow>(
    `SELECT * FROM appraisal_reviews WHERE company_id = $1
     AND appraisal_id = $2 ORDER BY kind, id`, [co(ctx), a.id]);
  const nominees = await nomineeIds(ctx, a.id);
  const refs = await personRefs(ctx.tx, co(ctx), [a.employee_id,
    ...(a.manager_employee_id === null ? [] : [a.manager_employee_id]),
    ...nominees, ...reviews.flatMap((r) => r.author_employee_id === null
      ? [] : [r.author_employee_id])]);
  const box = await sealer(ctx, "appraisal_reviews", "answers_enc");
  const rec = (r: ReviewRow): ReviewRecord => ({ kind: r.kind,
    author: r.author_employee_id === null ? null
      : refs.get(r.author_employee_id) ?? null,
    authorEmployeeId: r.author_employee_id, status: r.status,
    answers: box.open<ReviewAnswer[]>(r.id, r.answers_enc),
    overallRating: r.overall_rating,
    submittedAt: r.submitted_at === null ? null
      : isoTimestamp(r.submitted_at) });
  return { id: a.id, cycleId: a.cycle_id, cycleStatus: c.status,
    scaleValues: (c.scale ?? []).map((l) => l.value),
    questionIds: c.questions.map((q) => q.id),
    employee: refs.get(a.employee_id)!,
    manager: a.manager_employee_id === null ? null
      : refs.get(a.manager_employee_id) ?? null,
    reviews: reviews.map(rec),
    nominees: nominees.map((n) => refs.get(n)!),
    peerMinCount: c.peer_min_count ?? 0,
    finalRating: a.final_rating ?? null };
}

/** The appraisal as the caller may see it; strangers get 404. */
export async function viewAppraisal(ctx: ReqCtx, id: string) {
  const rec = await loadRecord(ctx, await appraisalRow(ctx, id));
  if (whoIs(ctx.tenant!, rec) === "other") throw new ApiError("NOT_FOUND");
  return appraisalViewFor(ctx.tenant!, rec);
}

export async function getAppraisal(ctx: IdCtx) {
  return viewAppraisal(ctx, ctx.params.id);
}

type ListQ = { cycleId?: string; employeeId?: string };

/** Owner and hr: all. Others: as subject or snapshotted manager. */
export async function listAppraisals(ctx: ReqCtx<unknown, ListQ>) {
  const q = ctx.query;
  const me = ctx.tenant!.employeeId;
  const all = ctx.tenant!.role === "owner" || ctx.tenant!.role === "hr";
  const rows = (await ctx.tx.query<AppraisalRow>(
    "SELECT * FROM appraisals WHERE company_id = $1 ORDER BY cycle_id, id",
    [co(ctx)])).filter((a) =>
    (all || (me !== null && (a.employee_id === me ||
      a.manager_employee_id === me))) &&
    (q.cycleId === undefined || a.cycle_id === q.cycleId) &&
    (q.employeeId === undefined || a.employee_id === q.employeeId));
  const items = [];
  for (const a of rows) {
    const rec = await loadRecord(ctx, a);
    items.push(summaryOf(whoIs(ctx.tenant!, rec), rec));
  }
  return { items };
}

/** The caller's active nominations in open cycles. */
export async function myPeerReviews(ctx: ReqCtx) {
  const me = ctx.tenant!.employeeId;
  if (me === null) return { items: [] };
  const rows = await ctx.tx.query<AppraisalRow & { status: string | null;
    name: string; peer_due: string | null }>(
    `SELECT a.*, r.status, c.name, c.due_dates->>'peer' AS peer_due
     FROM appraisal_peers p
     JOIN appraisals a ON a.company_id = p.company_id
       AND a.id = p.appraisal_id
     JOIN appraisal_cycles c ON c.company_id = a.company_id
       AND c.id = a.cycle_id
     LEFT JOIN appraisal_reviews r ON r.company_id = a.company_id
       AND r.appraisal_id = a.id AND r.kind = 'peer'
       AND r.author_employee_id = p.peer_employee_id
     WHERE p.company_id = $1 AND p.peer_employee_id = $2
       AND p.status = 'active' AND c.status = 'open'
     ORDER BY c.name, a.id`, [co(ctx), me]);
  const refs = await personRefs(ctx.tx, co(ctx),
    rows.map((r) => r.employee_id));
  return { items: rows.map((r) => ({ appraisalId: r.id,
    cycleId: r.cycle_id, cycleName: r.name,
    employee: refs.get(r.employee_id)!,
    status: (r.status ?? "none") as "draft" | "submitted" | "none",
    dueDate: r.peer_due }) ) };
}
