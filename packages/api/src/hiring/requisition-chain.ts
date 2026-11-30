import {
  DEFAULT_REQUISITION_CHAIN,
  REQUISITION_CHAINS,
  type RequisitionChain,
  type RequisitionSeat,
  type RequisitionSign,
} from "@payroll/contract";
import type { Db } from "../db/db";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";

/**
 * The chain that signs a requisition (LEDGER 24cf), as small pure
 * rules plus one lookup. The chain is fixed when the request is raised
 * (the approval spine's "requisition" type has a locked tenant chain).
 * A step needs every earlier step; each step is a different person
 * from every earlier step and from the one who raised it.
 */
export const seatsOf = (c: RequisitionChain): readonly RequisitionSeat[] =>
  REQUISITION_CHAINS[c];

export const isChain = (x: unknown): x is RequisitionChain =>
  typeof x === "string" && x in REQUISITION_CHAINS;

export const chainOrDefault = (x: unknown): RequisitionChain =>
  isChain(x) ? x : DEFAULT_REQUISITION_CHAIN;

/** The seat waiting now, or null when every step is signed. */
export function waitingSeat(chain: RequisitionChain,
  signs: readonly RequisitionSign[]): RequisitionSeat | null {
  return seatsOf(chain)[signs.length] ?? null;
}

/** Owner or hr holding an active finance "approve" grant on any entity. */
async function holdsFinanceGrant(tx: Db, companyId: string, userId: string,
  nowIso: string): Promise<boolean> {
  const rows = await tx.query(
    `SELECT 1 FROM finance_grants
      WHERE company_id = $1 AND user_id = $2 AND grant_name = 'approve'
        AND status = 'active' AND expires_at > $3 LIMIT 1`,
    [companyId, userId, nowIso]);
  return rows.length > 0;
}

/**
 * Throws unless the caller may take `seat`: HR is owner or hr, the
 * General Manager is an owner, Finance is an owner or hr who holds the
 * finance approve grant.
 */
export async function assertSeat(ctx: ReqCtx,
  seat: RequisitionSeat): Promise<void> {
  const role = ctx.tenant!.role;
  if (seat === "hr" && (role === "owner" || role === "hr")) return;
  if (seat === "gm" && role === "owner") return;
  if (seat === "finance" && (role === "owner" || role === "hr") &&
    await holdsFinanceGrant(ctx.tx, ctx.tenant!.companyId, ctx.user!.id,
      ctx.deps.now().toISOString())) return;
  throw new ApiError("FORBIDDEN");
}

/** Each step is a different person from every earlier step. */
export function assertNewPerson(signs: readonly RequisitionSign[],
  userId: string): void {
  if (signs.some((s) => s.by === userId)) throw new ApiError("SOD_VIOLATION");
}
