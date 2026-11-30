import type { AppDeps } from "../deps";
import { register, type App, type ReqCtx } from "../http/context";
import { guarded } from "../ledger/api-errors";
import { listClaimLedger } from "../ledger/expense-claim-clearing";
import {
  listExpenseGroups,
  setExpenseGroupAccount,
} from "../ledger/expense-groups";
import { assertReader, principalFor } from "../ledger/route-access";

/** Expense claims in the ledger (24bn): group accounts and claim state. */
export function registerLedgerExpenseRoutes(app: App, deps: AppDeps)
  : void {
  register(app, deps, "listExpenseGroupAccounts", (ctx: ReqCtx<unknown,
    { entityId: string }>) => guarded(async () => {
    const p = await principalFor(ctx, ctx.query.entityId);
    assertReader(p);
    return { items: await listExpenseGroups(ctx.tx, p,
      ctx.deps.now().toISOString()) };
  }));
  register(app, deps, "setExpenseGroupAccount", (ctx: ReqCtx<{
    entityId: string; account: string | null }, unknown,
    { group: string }>) => guarded(async () => {
    const p = await principalFor(ctx, ctx.body.entityId);
    return setExpenseGroupAccount(ctx.tx, p, { at: ctx.deps.now()
      .toISOString(), newId: ctx.deps.newId }, ctx.params.group,
    ctx.body.account);
  }));
  register(app, deps, "listExpenseClaimLedger", (ctx: ReqCtx<unknown,
    { entityId: string; limit?: number }>) => guarded(async () => {
    const p = await principalFor(ctx, ctx.query.entityId);
    assertReader(p);
    return { items: await listClaimLedger(ctx.tx, p.companyId, p.entityId,
      ctx.query.limit ?? 100) };
  }));
}
