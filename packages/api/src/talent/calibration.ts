import {
  CALIBRATION_NOTE,
  type Calibration,
  type CalibrationRow,
  type CalibrateRequest,
  type FinalRatingSet,
  type ScaleLevel,
} from "@payroll/contract";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { appraisalRow, loadRecord, viewAppraisal, type AppraisalRow } from
  "./appraisals";
import { audit } from "./audit";
import { co, nowIso, today, type IdCtx } from "./ctx";
import { cycleRow, toCycle, type CycleRow } from "./cycles";
import { meanOneDecimal, ratingDistribution } from "./distribution";
import { people } from "./people";
import type { AppraisalRecord } from "./review-view";
import { sealer } from "./seal";

const MANAGER_REASON = "Manager rating";

async function rowsOf(ctx: ReqCtx, cycleId: string) {
  return ctx.tx.query<AppraisalRow & { final_reason_enc: string | null }>(
    `SELECT * FROM appraisals WHERE company_id = $1 AND cycle_id = $2
     ORDER BY id`, [co(ctx), cycleId]);
}

const submitted = (rec: AppraisalRecord, kind: string) =>
  rec.reviews.filter((r) => r.kind === kind && r.status === "submitted");

/** Open only; reviews become read-only; optional manager copy. */
export async function startCalibration(ctx: IdCtx<CalibrateRequest>) {
  const c = await cycleRow(ctx.tx, co(ctx), ctx.params.id);
  if (c.status !== "open") throw new ApiError("CYCLE_NOT_OPEN");
  await ctx.tx.query(`UPDATE appraisal_cycles SET status = 'calibration'
    WHERE company_id = $1 AND id = $2 AND status = 'open'`,
  [co(ctx), c.id]);
  let copied = 0;
  if (ctx.body.copyManagerRatings) {
    const box = await sealer(ctx, "appraisals", "final_reason_enc");
    for (const a of await rowsOf(ctx, c.id)) {
      const m = submitted(await loadRecord(ctx, a, c), "manager")[0];
      if (m === undefined || m.overallRating === null) continue;
      await setFinal(ctx, a.id, m.overallRating,
        box.seal(a.id, MANAGER_REASON));
      copied++;
    }
  }
  await audit(ctx, "appraisal.calibration.started", "appraisal-cycle",
    c.id, { copied });
  return toCycle(await cycleRow(ctx.tx, co(ctx), c.id));
}

async function setFinal(ctx: ReqCtx, id: string, rating: number,
  reasonEnc: string) {
  await ctx.tx.query(
    `UPDATE appraisals SET final_rating = $3, final_reason_enc = $4,
       final_set_by = $5, final_set_at = $6 WHERE company_id = $1
     AND id = $2`, [co(ctx), id, rating, reasonEnc, ctx.user!.id,
      nowIso(ctx)]);
}

export async function setFinalRating(ctx: IdCtx<FinalRatingSet>) {
  const a = await appraisalRow(ctx, ctx.params.id);
  const c = await cycleRow(ctx.tx, co(ctx), a.cycle_id);
  if (c.status !== "calibration") {
    throw new ApiError("CYCLE_NOT_CALIBRATING");
  }
  if (!(c.scale ?? []).some((l) => l.value === ctx.body.rating)) {
    throw new ApiError("RATING_NOT_IN_SCALE");
  }
  const box = await sealer(ctx, "appraisals", "final_reason_enc");
  await setFinal(ctx, a.id, ctx.body.rating, box.seal(a.id,
    ctx.body.reason));
  await audit(ctx, "appraisal.final-rating.set", "appraisal", a.id,
    { changed: ["finalRating"] });
  return viewAppraisal(ctx, a.id);
}

/** Owner; calibration only; every appraisal has a final rating. */
export async function closeCycle(ctx: IdCtx) {
  const c = await cycleRow(ctx.tx, co(ctx), ctx.params.id);
  if (c.status !== "calibration") {
    throw new ApiError("CYCLE_NOT_CALIBRATING");
  }
  const rows = await rowsOf(ctx, c.id);
  const missing = rows.filter((a) => a.final_rating == null).map((a) => a.id);
  if (missing.length > 0) {
    throw new ApiError("FINAL_RATINGS_MISSING", undefined,
      { appraisalIds: missing });
  }
  await ctx.tx.query(`UPDATE appraisal_cycles SET status = 'closed',
    closed_at = $3 WHERE company_id = $1 AND id = $2`,
  [co(ctx), c.id, nowIso(ctx)]);
  await audit(ctx, "appraisal.cycle.closed", "appraisal-cycle", c.id,
    { participantCount: rows.length });
  return toCycle(await cycleRow(ctx.tx, co(ctx), c.id));
}

/** Any status after draft; rows by department name, then name. */
export async function getCalibration(ctx: IdCtx): Promise<Calibration> {
  const c = await cycleRow(ctx.tx, co(ctx), ctx.params.id);
  if (c.status === "draft") throw new ApiError("CYCLE_NOT_OPEN");
  const scale = c.scale ?? [];
  const rows = await calibrationRows(ctx, c);
  return { cycleId: c.id, status: c.status, scale, rows,
    distribution: scale.map((l) => ({ value: l.value, label: l.label,
      manager: rows.filter((r) => r.managerRating === l.value).length,
      final: rows.filter((r) => r.finalRating === l.value).length })),
    byDepartment: byDepartment(scale, rows),
    missingManagerReviews: rows.filter((r) => r.managerRating === null)
      .map((r) => r.appraisalId),
    note: CALIBRATION_NOTE };
}

async function calibrationRows(ctx: ReqCtx, c: CycleRow)
  : Promise<CalibrationRow[]> {
  const who = new Map((await people(ctx.tx, co(ctx), today(ctx)))
    .map((p) => [p.employeeId, p]));
  const box = await sealer(ctx, "appraisals", "final_reason_enc");
  const out: CalibrationRow[] = [];
  for (const a of await rowsOf(ctx, c.id)) {
    const rec = await loadRecord(ctx, a, c);
    const peers = submitted(rec, "peer");
    const p = who.get(a.employee_id);
    out.push({ appraisalId: a.id, employee: rec.employee,
      departmentId: p?.departmentId ?? null,
      departmentName: p?.departmentName ?? null, manager: rec.manager,
      selfRating: submitted(rec, "self")[0]?.overallRating ?? null,
      managerRating: submitted(rec, "manager")[0]?.overallRating ?? null,
      peerMean: peers.length >= rec.peerMinCount && peers.length > 0
        ? meanOneDecimal(peers.flatMap((r) => r.overallRating === null ? []
          : [r.overallRating])) : null,
      finalRating: a.final_rating ?? null,
      finalReason: a.final_reason_enc === null ? null
        : box.open<string>(a.id, a.final_reason_enc) });
  }
  const key = (r: CalibrationRow) =>
    `${r.departmentName === null ? "￿" : r.departmentName}\u0000` +
    `${r.employee.name}\u0000${r.appraisalId}`;
  return out.sort((x, y) => key(x) < key(y) ? -1 : key(x) > key(y) ? 1 : 0);
}

function byDepartment(scale: ScaleLevel[], rows: CalibrationRow[]) {
  const groups: { departmentId: string | null; name: string;
    final: { value: number; count: number }[] }[] = [];
  for (const r of rows) {
    if (groups.some((g) => g.departmentId === r.departmentId)) continue;
    const mine = rows.filter((x) => x.departmentId === r.departmentId);
    groups.push({ departmentId: r.departmentId,
      name: r.departmentName ?? "No department",
      final: ratingDistribution(scale, mine.map((x) => x.finalRating)) });
  }
  return groups;
}
