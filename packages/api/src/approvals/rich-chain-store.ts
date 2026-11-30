import type { SubjectType } from "@payroll/contract";
import { delegationProblem, flowRules, parseRuleSet, readRuleSet,
  readSubChainDefs, type Delegation, type FlowRuleSet }
  from "@payroll/engine/approvalflow";
import { EngineError } from "@payroll/engine";
import { appendAudit } from "../audit/audit";
import type { Db } from "../db/db";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { dubaiDate } from "../time/dubai";

/**
 * Where "richer approval chains" is kept: the company policy (a
 * versioned, insert-only row; none means off), one stored rule set per
 * subject type (the same) and delegations. Reads are for the adapter in
 * rich-chain.ts; writes are audited with codes and counts only.
 */
export async function richChainsOn(tx: Db, companyId: string)
  : Promise<boolean> {
  const [r] = await tx.query<{ richer_chains: boolean }>(
    `SELECT richer_chains FROM approval_flow_policy_versions
     WHERE company_id = $1 ORDER BY version DESC LIMIT 1`, [companyId]);
  return r?.richer_chains === true;
}

export async function loadRuleSet(tx: Db, companyId: string,
  type: SubjectType): Promise<FlowRuleSet | null> {
  const [r] = await tx.query<{ rule_set: unknown }>(
    `SELECT rule_set FROM approval_flow_rule_sets
     WHERE company_id = $1 AND subject_type = $2
     ORDER BY version DESC LIMIT 1`, [companyId, type]);
  return r === undefined ? null : readRuleSet(r.rule_set);
}

interface DelegationRow {
  from_user_id: string;
  to_user_id: string;
  starts_on: string;
  ends_on: string;
  subject_types: string[];
}

/** Delegations that have not ended and were not revoked. */
export async function loadDelegations(tx: Db, companyId: string,
  today: string): Promise<Delegation[]> {
  const rows = await tx.query<DelegationRow>(
    `SELECT from_user_id, to_user_id, starts_on, ends_on,
       array_to_json(subject_types) AS subject_types
     FROM approval_delegations WHERE company_id = $1 AND ends_on >= $2
       AND revoked_at IS NULL`, [companyId, today]);
  return rows.map((r) => ({ fromUserId: r.from_user_id,
    toUserId: r.to_user_id, startsOn: r.starts_on, endsOn: r.ends_on,
    docTypes: r.subject_types, revokedAt: null }));
}

/** The next version number of a versioned table, from its latest. */
async function nextVersion(tx: Db, table: string, where: string,
  params: unknown[]): Promise<number> {
  const [r] = await tx.query<{ v: number | null }>(
    `SELECT max(version) AS v FROM ${table} WHERE ${where}`, params);
  return (r?.v ?? 0) + 1;
}

/** Owner with MFA (route): turns the company policy on or off. */
export async function setRichChains(ctx: ReqCtx, on: boolean)
  : Promise<{ version: number; on: boolean }> {
  const c = ctx.tenant!.companyId;
  const version = await nextVersion(ctx.tx,
    "approval_flow_policy_versions", "company_id = $1", [c]);
  const at = ctx.deps.now().toISOString();
  await ctx.tx.query(
    `INSERT INTO approval_flow_policy_versions (company_id, version,
       richer_chains, set_by, set_at) VALUES ($1, $2, $3, $4, $5)`,
    [c, version, on, ctx.user!.id, at]);
  await appendAudit(ctx.tx, { companyId: c, at,
    actorUserId: ctx.user!.id, action: "approval-flow.policy-set",
    entityType: "approval-flow", entityId: null,
    data: { version, status: on ? "on" : "off" } });
  return { version, on };
}

/** Role keys a stored level may name: the roles a step can express. */
const ROLE_KEYS = new Set(["owner", "hr"]);

function checkRoles(set: FlowRuleSet): void {
  const levels = set.rules.flatMap((r) => r.levels);
  const stepRoles = levels.flatMap((l) => readSubChainDefs(l.subChains)
    .flatMap((b) => b.steps.map((st) => st.roleId ?? "owner")));
  const roles = [...stepRoles, ...levels.flatMap((l) =>
    [l.roleId ?? "owner", ...(l.branchRoleIds ?? [])])];
  if (roles.some((r) => !ROLE_KEYS.has(r))) {
    throw new ApiError("CHAIN_INVALID", undefined,
      { paths: ["ruleSet.rules.levels.roleId"] });
  }
}

/** Owner with MFA (route): stores a new version of a rule set. */
export async function putRuleSet(ctx: ReqCtx, type: SubjectType,
  raw: unknown): Promise<{ version: number }> {
  const c = ctx.tenant!.companyId;
  let set: FlowRuleSet;
  try {
    set = parseRuleSet(raw);
  } catch (e) {
    if (!(e instanceof EngineError)) throw e;
    throw new ApiError("CHAIN_INVALID", undefined,
      { paths: [`ruleSet:${e.code}`] });
  }
  checkRoles(set);
  const version = await nextVersion(ctx.tx, "approval_flow_rule_sets",
    "company_id = $1 AND subject_type = $2", [c, type]);
  const at = ctx.deps.now().toISOString();
  await ctx.tx.query(
    `INSERT INTO approval_flow_rule_sets (company_id, subject_type,
       version, rule_set, set_by, set_at) VALUES ($1, $2, $3, $4, $5, $6)`,
    [c, type, version, JSON.stringify(raw), ctx.user!.id, at]);
  await appendAudit(ctx.tx, { companyId: c, at,
    actorUserId: ctx.user!.id, action: "approval-flow.rules-set",
    entityType: "approval-flow", entityId: null,
    data: { subjectType: type, version, count: set.rules.length } });
  return { version };
}

export interface DelegationInput {
  toUserId: string;
  startsOn: string;
  endsOn: string;
  subjectTypes: string[];
}

/** A person covers their own sign-offs for some days (leave cover). */
export async function addDelegation(ctx: ReqCtx, input: DelegationInput)
  : Promise<{ id: string }> {
  const c = ctx.tenant!.companyId;
  const at = ctx.deps.now().toISOString();
  const bad = delegationProblem({ fromUserId: ctx.user!.id, ...input },
    dubaiDate(ctx.deps.now()), flowRules(dubaiDate(ctx.deps.now())));
  if (bad !== null) {
    throw new ApiError("VALIDATION_FAILED", undefined,
      { paths: [`delegation:${bad.code}`] });
  }
  const [to] = await ctx.tx.query(
    `SELECT 1 FROM memberships m JOIN users u ON u.id = m.user_id
     WHERE m.company_id = $1 AND m.user_id = $2 AND u.kind = 'human'`,
    [c, input.toUserId]);
  if (to === undefined) throw new ApiError("NOT_FOUND");
  const id = ctx.deps.newId();
  await ctx.tx.query(
    `INSERT INTO approval_delegations (id, company_id, from_user_id,
       to_user_id, starts_on, ends_on, subject_types, created_by,
       created_at) VALUES ($1, $2, $3, $4, $5, $6, $7::text[], $3, $8)`,
    [id, c, ctx.user!.id, input.toUserId, input.startsOn, input.endsOn,
      `{${input.subjectTypes.join(",")}}`, at]);
  await appendAudit(ctx.tx, { companyId: c, at,
    actorUserId: ctx.user!.id, action: "approval-flow.delegation-added",
    entityType: "approval-delegation", entityId: id,
    data: { count: input.subjectTypes.length } });
  return { id };
}

/** The person who gave the cover ends it early. */
export async function revokeDelegation(ctx: ReqCtx, id: string)
  : Promise<void> {
  const c = ctx.tenant!.companyId;
  const at = ctx.deps.now().toISOString();
  const rows = await ctx.tx.query(
    `UPDATE approval_delegations SET revoked_at = $4
     WHERE company_id = $1 AND id = $2 AND from_user_id = $3
       AND revoked_at IS NULL RETURNING id`,
    [c, id, ctx.user!.id, at]);
  if (rows.length === 0) throw new ApiError("NOT_FOUND");
  await appendAudit(ctx.tx, { companyId: c, at,
    actorUserId: ctx.user!.id, action: "approval-flow.delegation-revoked",
    entityType: "approval-delegation", entityId: id, data: {} });
}
