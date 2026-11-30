import type {
  PayGroupChain,
  PayGroupChainInput,
  PayGroupChainList,
} from "@payroll/contract";
import { appendAudit } from "../audit/audit";
import type { ReqCtx } from "../http/context";
import { assertFinanceReachable, refuse } from "./chain";
import {
  chainView,
  GROUP_LATEST,
  type VersionRow,
} from "./chain-store";
import type { Db } from "../db/db";

/**
 * The sign-off chain per pay group. A group is an opaque key (the
 * server has no pay groups yet). A group's chain is versioned and
 * insert-only like the company's; a group with none shows the company
 * chain, marked inherited.
 */
async function groupView(tx: Db, companyId: string, group: string)
  : Promise<PayGroupChain> {
  const [r] = await tx.query<VersionRow>(GROUP_LATEST, [companyId, group]);
  if (r === undefined) {
    return { ...(await chainView(tx, companyId)), group, inherited: true,
      appliesToRuns: false };
  }
  return { configured: true, version: r.version, steps: r.steps,
    setBy: r.set_by, setAt: r.set_at, group, inherited: false,
    appliesToRuns: false };
}

export const getPayGroupChain = (ctx: ReqCtx<unknown, unknown,
  { group: string }>): Promise<PayGroupChain> =>
  groupView(ctx.tx, ctx.tenant!.companyId, ctx.params.group);

/** Every group that has a chain of its own, by group key. */
export async function listPayGroupChains(ctx: ReqCtx)
  : Promise<PayGroupChainList> {
  const c = ctx.tenant!.companyId;
  const groups = await ctx.tx.query<{ pay_group: string }>(
    `SELECT DISTINCT pay_group FROM pay_group_chain_versions
     WHERE company_id = $1 ORDER BY pay_group`, [c]);
  const items: PayGroupChain[] = [];
  for (const g of groups) items.push(await groupView(ctx.tx, c, g.pay_group));
  return { items };
}

export async function putPayGroupChain(ctx: ReqCtx<PayGroupChainInput,
  unknown, { group: string }>): Promise<PayGroupChain> {
  const { tx, body } = ctx;
  const c = ctx.tenant!.companyId;
  const group = ctx.params.group;
  const steps = body.steps;
  if (steps[0]!.who !== "hr") {
    throw refuse("the first step is HR, who prepares the run", "steps");
  }
  if (!steps[steps.length - 1]!.mfaStepUp) {
    throw refuse("the last step needs a recent MFA code", "steps");
  }
  if (steps.some((s) => s.who === "finance")) {
    await assertFinanceReachable(ctx, c);
  }
  const [last] = await tx.query<VersionRow>(GROUP_LATEST, [c, group]);
  const version = (last?.version ?? 0) + 1;
  const at = ctx.deps.now().toISOString();
  await tx.query(
    `INSERT INTO pay_group_chain_versions (company_id, pay_group, version,
       steps, set_by, set_at) VALUES ($1, $2, $3, $4::jsonb, $5, $6)`,
    [c, group, version, JSON.stringify(steps), ctx.user!.id, at]);
  await appendAudit(tx, { companyId: c, at, actorUserId: ctx.user!.id,
    action: "pay-group-chain.updated", entityType: "pay-group-chain",
    entityId: c, data: { version, payGroup: group,
      chainWho: steps.map((s) => s.who) } });
  return groupView(tx, c, group);
}
