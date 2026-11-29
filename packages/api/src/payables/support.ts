import { parseLedgerMoney, formatLedgerMoney, ledgerFils } from
  "@payroll/engine";
import type { ReqCtx } from "../http/context";
import { stepUpOf } from "../auth/step-up";
import { ApiError } from "../http/errors";
import type { Db } from "../db/db";
import { CodedError } from "../coded-error";
import { loadPrincipal, type Principal } from "../ledger/principal";
import type { Stamp } from "../ledger/grants";

export const co = (ctx: ReqCtx) => ctx.tenant!.companyId;

export const stampOf = (ctx: ReqCtx): Stamp => ({
  at: ctx.deps.now().toISOString(), newId: ctx.deps.newId });

/** The caller on one entity of this company (404 for another's). */
export async function principalOn(ctx: ReqCtx, entityId: string)
  : Promise<Principal> {
  const [e] = await ctx.tx.query(
    `SELECT 1 FROM ledger_entities WHERE company_id = $1 AND id = $2`,
    [co(ctx), entityId]);
  if (e === undefined) throw new ApiError("NOT_FOUND");
  return loadPrincipal(ctx.tx, { companyId: co(ctx), entityId,
    userId: ctx.user!.id, ...stepUpOf(ctx),
    now: ctx.deps.now().toISOString() });
}

/** Any finance grant on the entity, or an owner, may read its books. */
export function assertReader(p: Principal): void {
  if (!p.isOwner && p.grants.size === 0) {
    throw new CodedError("GRANT_REQUIRED",
      "This needs a finance grant on this entity");
  }
}

/** The entity of a stored row, or a 404 (never another company's). */
export async function entityOfRow(tx: Db, companyId: string,
  table: "bills" | "suppliers" | "payment_batches", id: string)
  : Promise<string> {
  const [r] = await tx.query<{ entity_id: string }>(
    `SELECT entity_id FROM ${table} WHERE company_id = $1 AND id = $2`,
    [companyId, id]);
  if (r === undefined) throw new ApiError("NOT_FOUND");
  return r.entity_id;
}

/** Fils (bigint) to the wire text of a non-negative amount. */
export const wire = (f: bigint): string => formatLedgerMoney(ledgerFils(f));

/** The wire text to fils; a bad text is a code, not a crash. */
export function fromWire(text: string): bigint {
  return parseLedgerMoney(text);
}
