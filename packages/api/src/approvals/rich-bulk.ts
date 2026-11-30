import type { SubjectType } from "@payroll/contract";
import { bulkCaps, bulkSelection, flowRules, problem, screenBulk,
  type BulkItem, type BulkOutcome, type BulkSettings }
  from "@payroll/engine/approvalflow";
import { fils } from "@payroll/engine";
import type { ReqCtx } from "../http/context";
import { dubaiDate } from "../time/dubai";
import { handlerFor, loadRequest } from "./requests";
import { loadRuleSet, richChainsOn } from "./rich-chain-store";
import type { SubjectHandlers } from "./subjects";

/**
 * Bulk sign-off eligibility. Given the ticked requests it says which
 * the company's bulk limits allow and which are refused by name. It
 * decides nothing: each allowed request is still decided on its own
 * through `decide`, with every check of a single decision. Amounts come
 * from the stored subjects, never from the caller. Limits are those of
 * each subject type's rule set; a type without enabled bulk limits is
 * refused by name. The run as a whole is refused with an EngineError
 * (BULK_OFF, BULK_NONE, BULK_TOO_MANY, BULK_OVER_TOTAL).
 */
/** Tuning, not a rule: the most requests one ticked run may hold. */
const MAX_TICKED = 200;

type Found = { item: BulkItem; bulk: BulkSettings | null };

async function found(ctx: ReqCtx, handlers: SubjectHandlers, id: string,
  cache: Map<SubjectType, BulkSettings | null>): Promise<Found> {
  const c = ctx.tenant!.companyId;
  const r = await loadRequest(ctx.tx, c, id);
  if (!cache.has(r.subject_type)) {
    const set = await loadRuleSet(ctx.tx, c, r.subject_type);
    cache.set(r.subject_type, set?.bulk ?? null);
  }
  const f = await handlerFor(handlers, r.subject_type)
    .facts(ctx.tx, c, r.subject_id);
  return { item: { id, ref: r.subject_id, subjectType: r.subject_type,
    amount: f.total ?? fils(0n) }, bulk: cache.get(r.subject_type) ?? null };
}

export async function bulkEligibility(ctx: ReqCtx,
  handlers: SubjectHandlers, ids: readonly string[])
  : Promise<{ allowed: BulkItem[]; refused: BulkOutcome[] }> {
  const on = await richChainsOn(ctx.tx, ctx.tenant!.companyId);
  const wanted = bulkSelection(ids, { enabled: on, max: MAX_TICKED });
  const cache = new Map<SubjectType, BulkSettings | null>();
  const rules = flowRules(dubaiDate(ctx.deps.now()));
  const allowed: BulkItem[] = [];
  const refused: BulkOutcome[] = [];
  const byType = new Map<SubjectType, Found[]>();
  for (const id of wanted) {
    const f = await found(ctx, handlers, id, cache);
    const list = byType.get(f.item.subjectType as SubjectType) ?? [];
    byType.set(f.item.subjectType as SubjectType, [...list, f]);
  }
  for (const list of byType.values()) {
    const bulk = list[0]!.bulk;
    if (bulk === null || !bulk.enabled) {
      refused.push(...list.map(({ item }) => ({ id: item.id,
        ref: item.ref, outcome: "REFUSED" as const,
        reason: problem("BULK_OFF") })));
      continue;
    }
    bulkSelection(list.map((f) => f.item.id), bulk);
    const caps = bulkCaps(bulk.caps, bulk.roleCaps, ctx.tenant!.role);
    const out = screenBulk(list.map((f) => f.item), caps, rules);
    allowed.push(...out.allowed);
    refused.push(...out.refused);
  }
  return { allowed, refused };
}
