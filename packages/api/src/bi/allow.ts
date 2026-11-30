import type { BiAllowList, BiAllowSet } from "@payroll/contract";
import { channelAudit } from "../channels/audit";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import type { BiDeps } from "./handlers";

type Id = { id: string };

/** The key's own dataset ids; none stored means none allowed. */
export async function allowedFor(ctx: ReqCtx): Promise<string[]> {
  const rows = await ctx.tx.query<{ dataset_id: string }>(
    `SELECT a.dataset_id FROM bi_dataset_allow a
       JOIN api_keys k ON k.id = a.api_key_id AND k.company_id = a.company_id
      WHERE a.company_id = $1 AND k.service_user_id = $2
      ORDER BY a.dataset_id`, [ctx.tenant!.companyId, ctx.user!.id]);
  return rows.map((r) => r.dataset_id);
}

async function read(ctx: ReqCtx, id: string): Promise<BiAllowList> {
  const c = ctx.tenant!.companyId;
  const [k] = await ctx.tx.query<{ id: string }>(
    `SELECT id FROM api_keys WHERE company_id = $1 AND id = $2`, [c, id]);
  if (k === undefined) throw new ApiError("NOT_FOUND");
  const rows = await ctx.tx.query<{ dataset_id: string }>(
    `SELECT dataset_id FROM bi_dataset_allow
      WHERE company_id = $1 AND api_key_id = $2 ORDER BY dataset_id`,
    [c, id]);
  return { apiKeyId: id, datasets: rows.map((r) => r.dataset_id) };
}

export const getBiAllowList = (ctx: ReqCtx<unknown, unknown, Id>) =>
  read(ctx, ctx.params.id);

/** Replace the whole list; an unknown dataset id is refused. */
export async function setBiAllowList(
  ctx: ReqCtx<BiAllowSet, unknown, Id>, d: BiDeps) {
  const known = d.provider.datasets().map((x) => x.id);
  const bad = ctx.body.datasets.filter((x) => !known.includes(x));
  if (bad.length > 0) throw new ApiError("VALIDATION_FAILED", undefined,
    { fields: bad.map((x) => `body.datasets.${x}`) });
  const before = await read(ctx, ctx.params.id);
  const c = ctx.tenant!.companyId;
  const at = ctx.deps.now().toISOString();
  await ctx.tx.query(`DELETE FROM bi_dataset_allow
    WHERE company_id = $1 AND api_key_id = $2`, [c, ctx.params.id]);
  for (const x of ctx.body.datasets) {
    await ctx.tx.query(
      `INSERT INTO bi_dataset_allow (company_id, api_key_id, dataset_id,
         created_at, created_by) VALUES ($1, $2, $3, $4, $5)`,
      [c, ctx.params.id, x, at, ctx.user!.id]);
  }
  await channelAudit(ctx.tx, { companyId: c, at, actorUserId: ctx.user!.id,
    action: "bi.allow-list.set", entityType: "api-key",
    entityId: ctx.params.id,
    data: { datasetsBefore: before.datasets,
      datasetsAfter: ctx.body.datasets } as never });
  return read(ctx, ctx.params.id);
}
