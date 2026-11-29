import type {
  ApprovalTask,
  FinanceGrant,
  SubjectType,
} from "@payroll/contract";
import type { Fils } from "@payroll/engine";
import type { Db } from "../db/db";
import type { ReqCtx } from "../http/context";

/** What the spine needs to know about one subject (a claim, ...). */
export interface SubjectFacts {
  /** Null for a subject with no claimant (a lock, a close). */
  claimantEmployeeId: string | null;
  claimantUserId: string | null;
  /** Every user linked to the claimant employee (all are excluded). */
  claimantUserIds: string[];
  /** Who wrote the subject (creator, editors): never its approver. */
  makerUserIds: string[];
  lineManagerUserId: string | null;
  /** Null for a subject with no amount (chain mode `no-amount`). */
  total: Fils | null;
  overLimit: boolean;
  summary: ApprovalTask["summary"];
}

export type Outcome = "approved" | "rejected" | "returned";

/** One subject type's side of the spine. */
export interface SubjectHandler {
  type: SubjectType;
  facts(tx: Db, companyId: string, subjectId: string): Promise<SubjectFacts>;
  canView(ctx: ReqCtx, subjectId: string): Promise<boolean>;
  onClosed(ctx: ReqCtx, subjectId: string, outcome: Outcome): Promise<void>;
}

/** The subject a grant step is for: a grant is held per entity. */
export interface SubjectRef {
  type: string;
  id: string;
}

/**
 * Who holds a finance grant now (users, in one company). A grant is
 * held on an entity, and a request has none of its own, so the spine
 * passes the subject and the resolver finds the entity from it (the
 * finance resolver reads it from the subject's row). Until a resolver
 * is injected, or for a subject it does not know, nobody holds a
 * grant, so a grant step has no eligible approver and the request is
 * refused (422), never widened.
 */
export type GrantHolders = (tx: Db, companyId: string,
  grant: FinanceGrant, subject?: SubjectRef) => Promise<string[]>;

export const noGrantHolders: GrantHolders = async () => [];

export type SubjectHandlers = ReadonlyMap<SubjectType, SubjectHandler>;

export function handlerMap(list: readonly SubjectHandler[])
  : SubjectHandlers {
  return new Map(list.map((h) => [h.type, h]));
}

/**
 * The users linked to an employee and to their line manager (at most
 * one each: unique link, migration 013; a second row would make the
 * subquery fail loudly rather than guess).
 */
export async function employeeUsers(tx: Db, companyId: string,
  employeeId: string): Promise<{ claimantUserId: string | null;
  claimantUserIds: string[]; lineManagerUserId: string | null }> {
  const [r] = await tx.query<{ claimant: string | null;
    manager: string | null }>(
    `SELECT
       (SELECT m.user_id FROM memberships m WHERE m.company_id = e.company_id
          AND m.employee_id = e.id) AS claimant,
       (SELECT m.user_id FROM memberships m WHERE m.company_id = e.company_id
          AND m.employee_id = e.manager_id) AS manager
     FROM employees e WHERE e.company_id = $1 AND e.id = $2`,
    [companyId, employeeId]);
  return { claimantUserId: r?.claimant ?? null,
    claimantUserIds: await linkedUsers(tx, companyId, employeeId),
    lineManagerUserId: r?.manager ?? null };
}

/** Every user now linked to the employee (all are the claimant). */
export async function linkedUsers(tx: Db, companyId: string,
  employeeId: string): Promise<string[]> {
  const rows = await tx.query<{ user_id: string }>(
    `SELECT user_id FROM memberships
     WHERE company_id = $1 AND employee_id = $2`, [companyId, employeeId]);
  return rows.map((r) => r.user_id);
}
