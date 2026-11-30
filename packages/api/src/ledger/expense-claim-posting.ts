import {
  claimEventOf,
  dubaiDate,
  expenseClaimPosting,
  withGroupAccounts,
  type ClaimLineIn,
  type MapOverrides,
} from "@payroll/engine";
import { appendAudit } from "../audit/audit";
import type { Db } from "../db/db";
import type { HandlerDeps } from "../deps";
import {
  companyKeyOf,
  payloadOf,
  writePostingEvent,
} from "./outbox";
import { activeEntityCount, payrollEntity } from "./payroll-events";
import { CodedError } from "../coded-error";

/**
 * A claim signed off reaches the API ledger (LEDGER 24bn, the spec note
 * 2026-11-29-expense-map-api-note.md). The approval spine calls
 * `queueExpenseClaimPosting` from `onClosed`, in the approving
 * transaction, so the outbox row exists exactly when the approval does.
 * Nothing is posted here: the worker does, as for every other event.
 *
 * The journal is the web demo's, account for account (derive.ts): Dr the
 * category's expense account (net), Dr 1415 for only the VAT the person
 * entered, Cr 2130 for the whole claim. The account of a category is,
 * in order: the company's own override of that category (module
 * `expense-map` of the tenant settings), the company's account for the
 * category's group, the map's own account, the fallback 6690 with a
 * finding. It is read now and sealed in the event, so a later change to
 * the map never moves a claim already signed off.
 *
 * Idempotent: the key is company, source type `expense-claim`, the
 * claim id and revision 1, so signing off twice queues once. A company
 * with no ledger entity queues nothing (payroll without finance is by
 * design); with several active entities the sign-off is refused by name
 * rather than lost, as for the pay run.
 */
export const CLAIM_SOURCE = "expense-claim";

interface ClaimFacts {
  id: string;
  employee_id: string;
  total: bigint;
  created_by: string;
  submitted_by: string | null;
  revision: number;
}

interface ItemFacts {
  code: string;
  amount: bigint;
  vat_amount: bigint;
}

const ok = (v: unknown): v is string | number | boolean =>
  typeof v === "string" || typeof v === "number" || typeof v === "boolean";

/** The company's own category overrides (tenant module `expense-map`). */
export async function categoryOverrides(tx: Db, companyId: string)
  : Promise<MapOverrides> {
  const [r] = await tx.query<{ settings: { overrides?: unknown } }>(
    `SELECT settings FROM tenant_module_settings
     WHERE company_id = $1 AND module_id = 'expense-map'`, [companyId]);
  const o = r?.settings?.overrides;
  if (o === null || typeof o !== "object" || Array.isArray(o)) return {};
  return Object.fromEntries(Object.entries(o).filter(([, v]) => ok(v)));
}

/** The company's group accounts of one entity (a group with none is absent). */
export async function groupAccounts(tx: Db, companyId: string,
  entityId: string): Promise<Record<string, string>> {
  const rows = await tx.query<{ group_code: string;
    account_code: string | null }>(
    `SELECT group_code, account_code FROM expense_group_accounts
     WHERE company_id = $1 AND entity_id = $2`, [companyId, entityId]);
  return Object.fromEntries(rows.flatMap((r) => r.account_code === null
    ? [] : [[r.group_code, r.account_code]]));
}

async function openAccounts(tx: Db, companyId: string, entityId: string)
  : Promise<Set<string>> {
  const rows = await tx.query<{ code: string }>(
    `SELECT code FROM ledger_accounts WHERE company_id = $1
       AND entity_id = $2 AND active`, [companyId, entityId]);
  return new Set(rows.map((r) => r.code));
}

/** The ledger entity claims post to: one, none (no finance) or refused. */
export async function claimEntity(tx: Db, companyId: string)
  : Promise<string | null> {
  if (await activeEntityCount(tx, companyId) > 1) {
    throw new CodedError("PAYROLL_ENTITY_AMBIGUOUS",
      "More than one ledger entity is active, so the claim entry has no " +
      "single place to post");
  }
  return payrollEntity(tx, companyId);
}

const linesOf = (items: readonly ItemFacts[]): ClaimLineIn[] =>
  items.map((i) => ({ category: i.code,
    net: BigInt(i.amount) - BigInt(i.vat_amount),
    vat: BigInt(i.vat_amount) }));

/**
 * Queues the claim's posting event. Returns false when nothing was
 * queued (no ledger entity, or a claim of nothing). `signedOffBy` is
 * the final approver.
 */
export async function queueExpenseClaimPosting(tx: Db, deps: HandlerDeps,
  companyId: string, claimId: string, signedOffBy: string, at: string)
  : Promise<boolean> {
  const entityId = await claimEntity(tx, companyId);
  if (entityId === null) return false;
  const [c] = await tx.query<ClaimFacts>(
    `SELECT id, employee_id, total, created_by, submitted_by, revision
     FROM expense_claims WHERE company_id = $1 AND id = $2`,
    [companyId, claimId]);
  if (c === undefined || BigInt(c.total) <= 0n) return false;
  const items = await tx.query<ItemFacts>(
    `SELECT k.code, i.amount, i.vat_amount FROM expense_items i
     JOIN expense_categories k ON k.company_id = i.company_id
       AND k.id = i.category_id
     WHERE i.company_id = $1 AND i.claim_id = $2 AND i.revision = $3
       AND i.amount > 0 ORDER BY i.idx`, [companyId, claimId, c.revision]);
  const date = dubaiDate(at);
  const overrides = withGroupAccounts(
    await groupAccounts(tx, companyId, entityId),
    await categoryOverrides(tx, companyId));
  const open = await openAccounts(tx, companyId, entityId);
  const posting = expenseClaimPosting(linesOf(items), date, overrides,
    (a) => open.has(a));
  const ev = claimEventOf(posting);
  const total = ev.groups.reduce((n, g) => n + (g.terms["bill.gross"] ?? 0n),
    0n);
  const sums = (t: "bill.net" | "bill.vat" | "bill.gross") =>
    ev.groups.reduce((n, g) => n + (g.terms[t] ?? 0n), 0n).toString();
  const key = await companyKeyOf(tx, deps, companyId);
  const w = await writePostingEvent(tx, key, { companyId, entityId,
    sourceType: CLAIM_SOURCE, sourceId: claimId, revision: 1,
    event: "expense-claim", entryDate: date,
    payload: payloadOf(ev.groups, { employees: [{ ref: claimId, terms: {
      "bill.net": sums("bill.net"), "bill.vat": sums("bill.vat"),
      "bill.gross": sums("bill.gross") } }] }),
    preparedBy: c.submitted_by ?? c.created_by, signedOffBy, at,
    newId: deps.newId });
  if (w.inserted) {
    await appendAudit(tx, { companyId, at, actorUserId: signedOffBy,
      action: "ledger.expense-claim-queued", entityType: "expense-claim",
      entityId: claimId, data: { itemCount: items.length,
        findingCount: posting.findings.length } });
  }
  return total > 0n;
}

/**
 * A claim voided (an approved claim cancelled before any pay run took
 * it): queues revision 2 of its source, which reverses the journal of
 * revision 1 and posts nothing else. Returns false when the claim never
 * reached the ledger. Idempotent on (source, revision 2).
 */
export async function queueExpenseClaimVoid(tx: Db, deps: HandlerDeps,
  companyId: string, claimId: string, by: string, at: string)
  : Promise<boolean> {
  const [first] = await tx.query<{ entity_id: string; prepared_by: string;
    signed_off_by: string }>(
    `SELECT entity_id, prepared_by, signed_off_by FROM posting_events
     WHERE company_id = $1 AND source_type = $2 AND source_id = $3
       AND revision = 1`, [companyId, CLAIM_SOURCE, claimId]);
  if (first === undefined) return false;
  const key = await companyKeyOf(tx, deps, companyId);
  const w = await writePostingEvent(tx, key, { companyId,
    entityId: first.entity_id, sourceType: CLAIM_SOURCE, sourceId: claimId,
    revision: 2, event: "expense-claim-void", entryDate: dubaiDate(at),
    payload: payloadOf([]), signedOffBy: by, at,
    // The maker and the decider of an event are two people.
    preparedBy: first.prepared_by !== by ? first.prepared_by
      : first.signed_off_by, newId: deps.newId });
  if (w.inserted) {
    await appendAudit(tx, { companyId, at, actorUserId: by,
      action: "ledger.expense-claim-void-queued",
      entityType: "expense-claim", entityId: claimId, data: {} });
  }
  return w.inserted;
}
