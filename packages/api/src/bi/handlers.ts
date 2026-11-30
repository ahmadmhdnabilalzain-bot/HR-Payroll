import { BI_SCOPE, type BiFeedQuery } from "@payroll/contract";
import { CsvReply, type ReqCtx } from "../http/context";
import { feedCsv, feedJson } from "./format";
import { planFeed } from "./plan";
import type { DatasetProvider, FeedPrincipal } from "./port";

/** What the route needs beside the provider: the token's own record. */
export interface TokenPolicy {
  allowed(ctx: ReqCtx): Promise<readonly string[]>;
  creatorRole(ctx: ReqCtx): Promise<string | null>;
}

export interface BiDeps { provider: DatasetProvider; policy: TokenPolicy }

async function principalOf(ctx: ReqCtx, d: BiDeps): Promise<FeedPrincipal> {
  const keyed = ctx.tenant!.apiScopes;
  if (keyed === undefined) {
    // A session never reads pay through the feed.
    return { scopes: [BI_SCOPE], creatorRole: ctx.tenant!.role,
      allowed: d.provider.datasets().map((x) => x.id) };
  }
  return { scopes: keyed, creatorRole: await d.policy.creatorRole(ctx),
    allowed: await d.policy.allowed(ctx) };
}

export async function listBiDatasets(ctx: ReqCtx, d: BiDeps) {
  const p = await principalOf(ctx, d);
  const items = d.provider.datasets().filter((x) =>
    p.allowed.includes(x.id) && p.creatorRole !== "it");
  return { items };
}

export async function getBiFeed(ctx: ReqCtx<unknown, BiFeedQuery,
  { dataset: string }>, d: BiDeps) {
  const p = await principalOf(ctx, d);
  const plan = planFeed(d.provider.datasets(), p, ctx.params.dataset,
    ctx.query);
  const all = await d.provider.rows(plan.dataset.id,
    { companyId: ctx.tenant!.companyId, tx: ctx.tx });
  if (ctx.query.format === "csv") {
    return new CsvReply(feedCsv(plan, all), `${plan.dataset.id}.csv`);
  }
  return feedJson(plan, all, ctx.deps.now().toISOString());
}
