import type {
  AppraisalQuestion,
  PeerNomination,
  ReviewAnswer,
  ReviewKind,
  ReviewSave,
} from "@payroll/contract";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { appraisalRow, nomineeIds, viewAppraisal, type AppraisalRow } from
  "./appraisals";
import { audit } from "./audit";
import { co, isPayroll, nowIso, today } from "./ctx";
import { cycleRow, type CycleRow } from "./cycles";
import { people } from "./people";
import { sealJson } from "./seal";

type SaveCtx = ReqCtx<ReviewSave, unknown, { id: string; kind: ReviewKind }>;

/** Who may write this kind of review (others 404; disabled 409). */
function checkAuthor(ctx: ReqCtx, kind: ReviewKind, a: AppraisalRow,
  c: CycleRow, nominees: string[]) {
  const me = ctx.tenant!.employeeId;
  const ok = kind === "self" ? me !== null && me === a.employee_id
    : kind === "manager" ? (a.manager_employee_id === null ? isPayroll(ctx)
      : me !== null && me === a.manager_employee_id)
      : me !== null && nominees.includes(me);
  if (!ok) throw new ApiError("NOT_FOUND");
  if ((kind === "self" && !c.self_review) ||
    (kind === "peer" && !c.peer_review.enabled)) {
    throw new ApiError("REVIEW_KIND_DISABLED");
  }
}

/** Answers match the cycle's questions and scale; submit is complete. */
function checkAnswers(b: ReviewSave, kind: ReviewKind, c: CycleRow)
  : ReviewAnswer[] {
  const values = (c.scale ?? []).map((l) => l.value);
  const qs = new Map<string, AppraisalQuestion>(c.questions
    .filter((q) => q.appliesTo.includes(kind)).map((q) => [q.id, q]));
  const seen = new Set<string>();
  const out = b.answers.map((x) => {
    const q = qs.get(x.questionId);
    const rating = x.rating ?? null;
    if (q === undefined || seen.has(x.questionId) ||
      (rating !== null && q.kind === "text")) {
      throw new ApiError("ANSWER_INVALID", undefined,
        { questionId: x.questionId });
    }
    seen.add(x.questionId);
    if (rating !== null && !values.includes(rating)) {
      throw new ApiError("RATING_NOT_IN_SCALE");
    }
    return { questionId: x.questionId, rating, comment: x.comment ?? null };
  });
  const overall = b.overallRating ?? null;
  if (overall !== null && !values.includes(overall)) {
    throw new ApiError("RATING_NOT_IN_SCALE");
  }
  if (b.submit) {
    const missing = [...qs.values()].filter((q) => q.kind === "rating" &&
      out.find((a) => a.questionId === q.id)?.rating == null)
      .map((q) => q.id);
    if (kind === "manager" && overall === null) missing.push("overallRating");
    if (missing.length > 0) {
      throw new ApiError("REVIEW_INCOMPLETE", undefined, { missing });
    }
  }
  return out;
}

async function existing(ctx: ReqCtx, a: AppraisalRow, kind: ReviewKind) {
  const me = ctx.tenant!.employeeId;
  const [r] = await ctx.tx.query<{ id: string; status: string }>(
    `SELECT id, status FROM appraisal_reviews WHERE company_id = $1
     AND appraisal_id = $2 AND kind = $3 AND (kind <> 'peer'
       OR author_employee_id = $4) FOR UPDATE`, [co(ctx), a.id, kind, me]);
  return r;
}

export async function saveReview(ctx: SaveCtx) {
  const a = await appraisalRow(ctx, ctx.params.id);
  const c = await cycleRow(ctx.tx, co(ctx), a.cycle_id);
  const kind = ctx.params.kind;
  checkAuthor(ctx, kind, a, c, await nomineeIds(ctx, a.id));
  if (c.status !== "open") throw new ApiError("CYCLE_NOT_OPEN");
  const answers = checkAnswers(ctx.body, kind, c);
  const prev = await existing(ctx, a, kind);
  if (prev?.status === "submitted") throw new ApiError("REVIEW_SUBMITTED");
  const id = prev?.id ?? ctx.deps.newId();
  const enc = await sealJson(ctx, "appraisal_reviews", "answers_enc", id,
    answers);
  const status = ctx.body.submit ? "submitted" : "draft";
  const at = ctx.body.submit ? nowIso(ctx) : null;
  const overall = ctx.body.overallRating ?? null;
  if (prev === undefined) {
    await ctx.tx.query(
      `INSERT INTO appraisal_reviews (id, company_id, appraisal_id, kind,
         author_user_id, author_employee_id, status, answers_enc,
         overall_rating, submitted_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [id, co(ctx), a.id, kind, ctx.user!.id, ctx.tenant!.employeeId,
        status, enc, overall, at]);
  } else {
    await ctx.tx.query(
      `UPDATE appraisal_reviews SET status = $3, answers_enc = $4,
         overall_rating = $5, submitted_at = $6, author_user_id = $7
       WHERE company_id = $1 AND id = $2`,
      [co(ctx), id, status, enc, overall, at, ctx.user!.id]);
  }
  if (ctx.body.submit) {
    await audit(ctx, "appraisal.review.submitted", "appraisal", a.id,
      { kind });
  }
  return viewAppraisal(ctx, a.id);
}

/** Active employees linked to an active (unrevoked) member. */
async function eligiblePeers(ctx: ReqCtx): Promise<Set<string>> {
  const active = new Set((await people(ctx.tx, co(ctx), today(ctx)))
    .filter((p) => p.active).map((p) => p.employeeId));
  const linked = await ctx.tx.query<{ employee_id: string }>(
    `SELECT employee_id FROM memberships WHERE company_id = $1
     AND employee_id IS NOT NULL AND revoked_at IS NULL`, [co(ctx)]);
  return new Set(linked.map((l) => l.employee_id)
    .filter((e) => active.has(e)));
}

type NomCtx = ReqCtx<PeerNomination, unknown, { id: string }>;

export async function nominatePeers(ctx: NomCtx) {
  const a = await appraisalRow(ctx, ctx.params.id);
  const me = ctx.tenant!.employeeId;
  if (!isPayroll(ctx) && (me === null || me !== a.manager_employee_id)) {
    throw new ApiError("NOT_FOUND");
  }
  const c = await cycleRow(ctx.tx, co(ctx), a.cycle_id);
  if (c.status !== "open") throw new ApiError("CYCLE_NOT_OPEN");
  if (!c.peer_review.enabled) throw new ApiError("REVIEW_KIND_DISABLED");
  const ids = [...new Set(ctx.body.peerEmployeeIds)];
  const ok = await eligiblePeers(ctx);
  if (ids.some((p) => !ok.has(p) || p === a.employee_id ||
    p === a.manager_employee_id)) throw new ApiError("PEER_INVALID");
  if (ids.length > c.peer_review.maxPeers) throw new ApiError("PEER_COUNT");
  await replaceNominees(ctx, a, ids);
  await audit(ctx, "appraisal.peers.nominated", "appraisal", a.id,
    { count: ids.length });
  return viewAppraisal(ctx, a.id);
}

async function replaceNominees(ctx: ReqCtx, a: AppraisalRow, ids: string[]) {
  const dropped = (await nomineeIds(ctx, a.id)).filter((p) =>
    !ids.includes(p));
  if (dropped.length > 0) {
    const done = await ctx.tx.query(
      `SELECT 1 FROM appraisal_reviews WHERE company_id = $1
       AND appraisal_id = $2 AND kind = 'peer' AND status = 'submitted'
       AND author_employee_id = ANY($3::uuid[])`, [co(ctx), a.id, dropped]);
    if (done.length > 0) throw new ApiError("PEER_ALREADY_SUBMITTED");
    await ctx.tx.query(
      `UPDATE appraisal_peers SET status = 'removed' WHERE company_id = $1
       AND appraisal_id = $2 AND peer_employee_id = ANY($3::uuid[])`,
      [co(ctx), a.id, dropped]);
  }
  for (const p of ids) {
    await ctx.tx.query(
      `INSERT INTO appraisal_peers (company_id, appraisal_id,
         peer_employee_id, status) VALUES ($1, $2, $3, 'active')
       ON CONFLICT (appraisal_id, peer_employee_id)
       DO UPDATE SET status = 'active'`, [co(ctx), a.id, p]);
  }
}
