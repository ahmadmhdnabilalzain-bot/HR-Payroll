import type { BonusPlan, BonusPlanPut } from "@payroll/contract";
import { isoTimestamp } from "../db/db";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { audit } from "./audit";
import { co, nowIso, type IdCtx } from "./ctx";
import { cycleRow } from "./cycles";

interface PlanRow { cycle_id: string; body: BonusPlanPut; locked: boolean;
  updated_by: string; updated_at: string }

/** The cycle's plan, or null. `lock` serialises generate calls. */
export async function planRow(ctx: ReqCtx, cycleId: string, lock = false)
  : Promise<PlanRow | null> {
  const [r] = await ctx.tx.query<PlanRow>(
    `SELECT * FROM bonus_plans WHERE company_id = $1 AND cycle_id = $2
     ${lock ? "FOR UPDATE" : ""}`, [co(ctx), cycleId]);
  return r ?? null;
}

const toPlan = (r: PlanRow): BonusPlan => ({ ...r.body, cycleId: r.cycle_id,
  basis: "monthly-basic", locked: r.locked, updatedBy: r.updated_by,
  updatedAt: isoTimestamp(r.updated_at) });

export async function getBonusPlan(ctx: IdCtx) {
  await cycleRow(ctx.tx, co(ctx), ctx.params.id);
  const r = await planRow(ctx, ctx.params.id);
  if (r === null) throw new ApiError("NOT_FOUND");
  return toPlan(r);
}

/** Every value of the cycle's scale snapshot exactly once. */
function checkCovers(b: BonusPlanPut, values: number[]) {
  const given = b.bpsByRating.map((x) => x.rating);
  const missing = values.filter((v) => !given.includes(v));
  const extra = given.filter((g, i) => !values.includes(g) ||
    given.indexOf(g) !== i);
  if (missing.length > 0 || extra.length > 0) {
    throw new ApiError("BONUS_PLAN_INVALID", undefined, {
      missing: missing.map(String), extra: extra.map(String) });
  }
}

/** Owner (route). Locked once proposals were generated. */
export async function putBonusPlan(ctx: IdCtx<BonusPlanPut>) {
  const c = await cycleRow(ctx.tx, co(ctx), ctx.params.id);
  const values = (c.scale ?? []).map((l) => l.value);
  if (values.length === 0) throw new ApiError("CYCLE_NOT_OPEN");
  const cur = await planRow(ctx, c.id, true);
  if (cur?.locked === true) throw new ApiError("BONUS_PLAN_LOCKED");
  checkCovers(ctx.body, values);
  await ctx.tx.query(
    `INSERT INTO bonus_plans (company_id, cycle_id, body, locked,
       updated_by, updated_at) VALUES ($1, $2, $3, false, $4, $5)
     ON CONFLICT (cycle_id) DO UPDATE SET body = $3, updated_by = $4,
       updated_at = $5`,
    [co(ctx), c.id, JSON.stringify(ctx.body), ctx.user!.id, nowIso(ctx)]);
  await audit(ctx, "bonus.plan.updated", "appraisal-cycle", c.id);
  return toPlan((await planRow(ctx, c.id))!);
}
