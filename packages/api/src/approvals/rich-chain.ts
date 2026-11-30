import type { ApproverSpec, Role, SubjectType } from "@payroll/contract";
import { escalationPath, flowRules, delegatesFor, planChain,
  type ChainLevel, type Delegation, type ExprFacts, type FlowRuleSet,
  type FlowRules, type ReportingLine } from "@payroll/engine/approvalflow";
import { fils } from "@payroll/engine";
import type { Db } from "../db/db";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { dubaiDate } from "../time/dubai";
import { hasDistinctApprovers, type ResolvedStep } from "./resolve";
import { loadDelegations, loadRuleSet, richChainsOn }
  from "./rich-chain-store";
import type { SubjectFacts } from "./subjects";

/**
 * The adapter between the request spine and the approvalflow engine.
 * Only when the company policy "richer approval chains" is on AND a
 * rule set is stored for the subject type does it ask the engine for
 * the chain (conditions on fields, manager routes, branches, fallback
 * approver, delegates); otherwise `richSteps` returns undefined and the
 * amount tier chain of resolve.ts runs exactly as before.
 *
 * Parallel branches become consecutive steps (every branch role signs,
 * one after another): the step table holds one live step at a time, so
 * this is stricter than parallel, never looser.
 */
export interface RichInput {
  type: SubjectType;
  subjectId: string;
  facts: SubjectFacts;
  submitterUserId: string;
  /** Never eligible: claimant, submitter, makers. */
  excluded: string[];
}

interface Member { userId: string; role: Role }
interface Target { roleKey: string; userIds: readonly string[] }

const MAX_STEPS = 6;

async function members(tx: Db, companyId: string): Promise<Member[]> {
  const rows = await tx.query<{ user_id: string; role: Role }>(
    `SELECT m.user_id, m.role FROM memberships m JOIN users u
     ON u.id = m.user_id WHERE m.company_id = $1 AND u.kind = 'human'`,
    [companyId]);
  return rows.map((m) => ({ userId: m.user_id, role: m.role }));
}

/** The reporting line above `userId`, as users (people with accounts). */
async function lineAbove(tx: Db, companyId: string, userId: string,
  all: Member[]): Promise<ReportingLine> {
  const up = await tx.query<{ id: string; manager_id: string | null }>(
    `WITH RECURSIVE up AS (
       SELECT e.id, e.manager_id, 1 AS depth FROM employees e
       JOIN memberships m ON m.company_id = e.company_id
         AND m.employee_id = e.id
       WHERE e.company_id = $1 AND m.user_id = $2
       UNION ALL
       SELECT e.id, e.manager_id, up.depth + 1 FROM employees e
       JOIN up ON e.id = up.manager_id
       WHERE e.company_id = $1 AND up.depth < 12)
     SELECT id, manager_id FROM up`, [companyId, userId]);
  const links = await tx.query<{ employee_id: string; user_id: string }>(
    `SELECT employee_id, user_id FROM memberships WHERE company_id = $1
       AND employee_id = ANY ($2::uuid[])`,
    [companyId, `{${up.map((r) => r.id).join(",")}}`]);
  const userOf = new Map(links.map((l) => [l.employee_id, l.user_id]));
  const managerOf = new Map<string, string>();
  for (const r of up) {
    const from = userOf.get(r.id);
    const to = r.manager_id === null ? undefined : userOf.get(r.manager_id);
    if (from !== undefined && to !== undefined) managerOf.set(from, to);
  }
  return { managerOf, eligible: new Set(all.map((m) => m.userId)) };
}

async function exprFacts(ctx: ReqCtx, i: RichInput, today: string)
  : Promise<ExprFacts> {
  const c = ctx.tenant!.companyId;
  const emp = i.facts.claimantEmployeeId;
  const [d] = emp === null ? [] : await ctx.tx.query<{ department_id:
    string | null }>("SELECT department_id FROM employees " +
    "WHERE company_id = $1 AND id = $2", [c, emp]);
  const department = d?.department_id ?? null;
  return { amount: i.facts.total ?? fils(0n), discountBps: null,
    docDate: today, overBudget: null,
    lists: department === null ? {} : { department: [department] } };
}

/** Holders of an expressible role (owner, hr), not excluded. */
function holders(role: string, all: Member[], excluded: Set<string>)
  : string[] {
  if (role !== "owner" && role !== "hr") return [];
  return all.filter((m) => m.role === role && !excluded.has(m.userId))
    .map((m) => m.userId).sort();
}

function eligibleFor(t: Target, all: Member[], excluded: Set<string>,
  set: FlowRuleSet, rules: FlowRules): { who: string[]; role: string } {
  const named = t.userIds.filter((u) => !excluded.has(u) &&
    all.some((m) => m.userId === u));
  if (named.length > 0) return { who: named, role: "user" };
  const start = t.userIds.length > 0 ? "user" : t.roleKey;
  for (const role of escalationPath(set.fallback, start, rules)) {
    const found = holders(role, all, excluded);
    if (found.length > 0) return { who: found, role };
  }
  return { who: [], role: start };
}

function specOf(role: string, who: string[]): ApproverSpec {
  return role === "owner" || role === "hr" ? { kind: "role", role }
    : { kind: "user", userId: who[0]! };
}

/** The targets a routed level asks for, branches one after another. */
function targetsOf(level: ChainLevel): Target[] {
  const role = (r: string | null) => r ?? "hr";
  if (level.branchRoleIds !== undefined && level.branchRoleIds.length > 0) {
    return level.branchRoleIds.map((r) => ({ roleKey: r, userIds: [] }));
  }
  if (level.subChains !== undefined) {
    return level.subChains.flatMap((b) => b.steps.map((s) =>
      ({ roleKey: role(s.roleId), userIds: s.userIds })));
  }
  return [{ roleKey: role(level.roleId), userIds: level.userIds }];
}

interface Ctx2 {
  all: Member[];
  excluded: Set<string>;
  set: FlowRuleSet;
  rules: FlowRules;
  delegations: Delegation[];
  type: SubjectType;
  today: string;
}

function stepFor(t: Target, order: number, c: Ctx2): ResolvedStep {
  const { who, role } = eligibleFor(t, c.all, c.excluded, c.set, c.rules);
  if (who.length === 0) throw new ApiError("NO_ELIGIBLE_APPROVER");
  const cover = delegatesFor(c.delegations, who, c.type, c.today)
    .filter((u) => !c.excluded.has(u) && c.all.some((m) => m.userId === u));
  // A step with cover is a named step: the role check at decide time
  // would turn the delegate away, so the holders are named instead.
  const approver: ApproverSpec = cover.length > 0
    ? { kind: "user", userId: who[0]! } : specOf(role, who);
  return { order, approver,
    eligible: [...new Set([...who, ...cover])].sort() };
}

/**
 * The steps the engine gives for this subject, or undefined to use the
 * tier chain (policy off, no rule set, or no rule covers the document).
 * Throws 422 NO_ELIGIBLE_APPROVER when a step has nobody, as the tier
 * chain does.
 */
export async function richSteps(ctx: ReqCtx, i: RichInput)
  : Promise<ResolvedStep[] | undefined> {
  const c = ctx.tenant!.companyId;
  if (!(await richChainsOn(ctx.tx, c))) return undefined;
  const set = await loadRuleSet(ctx.tx, c, i.type);
  if (set === null) return undefined;
  const today = dubaiDate(ctx.deps.now());
  const all = await members(ctx.tx, c);
  const requester = i.facts.claimantUserId ?? i.submitterUserId;
  const plan = planChain(set, await exprFacts(ctx, i, today),
    { line: await lineAbove(ctx.tx, c, requester, all),
      requesterId: requester, excluded: i.excluded,
      fallbackRoleId: "hr" });
  if (plan === null) return undefined;
  const cx: Ctx2 = { all, excluded: new Set(i.excluded), set,
    rules: flowRules(today), type: i.type, today,
    delegations: await loadDelegations(ctx.tx, c, today) };
  const steps = plan.levels.flatMap(targetsOf)
    .map((t, n) => stepFor(t, n + 1, cx));
  if (steps.length === 0 || steps.length > MAX_STEPS ||
    !hasDistinctApprovers(steps.map((s) => s.eligible))) {
    throw new ApiError("NO_ELIGIBLE_APPROVER");
  }
  return steps;
}
