import type {
  RatingScale,
  RatingScaleCreate,
  RatingScaleUpdate,
  ScaleLevel,
} from "@payroll/contract";
import type { Db } from "../db/db";
import { isoTimestamp } from "../db/db";
import type { ReqCtx } from "../http/context";
import { audit } from "./audit";
import { changedKeys, co, found, nowIso, type IdCtx } from "./ctx";

interface ScaleRow {
  id: string;
  name: string;
  levels: ScaleLevel[];
  status: "active" | "retired";
  created_at: string;
  in_use: boolean;
}

/** A scale is in use while settings or an appraisal cycle name it. */
const SELECT = `SELECT s.id, s.name, s.levels, s.status, s.created_at,
  (EXISTS (SELECT 1 FROM talent_settings t WHERE t.company_id =
     s.company_id AND t.body->>'skillScaleId' = s.id::text)
   OR EXISTS (SELECT 1 FROM appraisal_cycles c WHERE c.company_id =
     s.company_id AND c.rating_scale_id = s.id)) AS in_use
  FROM rating_scales s WHERE s.company_id = $1`;

const toScale = (r: ScaleRow): RatingScale => ({ id: r.id, name: r.name,
  levels: r.levels, status: r.status, inUse: r.in_use,
  createdAt: isoTimestamp(r.created_at) });

/** One scale of the company, else 404 NOT_FOUND. */
export async function loadScale(tx: Db, companyId: string, id: string)
  : Promise<RatingScale> {
  const [r] = await tx.query<ScaleRow>(`${SELECT} AND s.id = $2`,
    [companyId, id]);
  return toScale(found(r));
}

export async function listScales(ctx: ReqCtx) {
  const rows = await ctx.tx.query<ScaleRow>(
    `${SELECT} ORDER BY s.created_at, s.id`, [co(ctx)]);
  return { items: rows.map(toScale) };
}

export async function createScale(ctx: ReqCtx<RatingScaleCreate>) {
  const id = ctx.deps.newId();
  await ctx.tx.query(
    `INSERT INTO rating_scales (id, company_id, name, levels, status,
       created_by, created_at) VALUES ($1, $2, $3, $4, 'active', $5, $6)`,
    [id, co(ctx), ctx.body.name, JSON.stringify(ctx.body.levels),
      ctx.user!.id, nowIso(ctx)]);
  await audit(ctx, "rating.scale.created", "rating-scale", id);
  return loadScale(ctx.tx, co(ctx), id);
}

/** Running cycles keep their snapshot, so edits change nothing there. */
export async function updateScale(ctx: IdCtx<RatingScaleUpdate>) {
  const s = await loadScale(ctx.tx, co(ctx), ctx.params.id);
  const b = ctx.body;
  await ctx.tx.query(
    `UPDATE rating_scales SET name = $3, levels = $4, status = $5
     WHERE company_id = $1 AND id = $2`,
    [co(ctx), s.id, b.name ?? s.name, JSON.stringify(b.levels ?? s.levels),
      b.status ?? s.status]);
  await audit(ctx, "rating.scale.updated", "rating-scale", s.id,
    { changed: changedKeys(b) });
  return loadScale(ctx.tx, co(ctx), s.id);
}
