/**
 * Pure rules of multi-level approval chains: which levels apply to an amount, who may decide a
 * level, when a level is complete, and the "one person, two consecutive levels" check. Kept free
 * of database imports so it can be unit-tested; the services load the rows and pass them in.
 */
import { D, type DecimalInput } from "@/server/money";
import { readBranches, subChainTarget, type BranchDecision, type ResolvedBranch } from "./sub-chains";

export type LevelMode = "ANY" | "ALL";

export type LevelDefinition = {
  levelNo: number;
  name: string;
  roleId: string | null;
  userIds: readonly string[];
  mode: LevelMode;
  minAmount: DecimalInput;
  /** How the approvers are found (see routing.ts); absent means a fixed role or named people. */
  approverType?: "FIXED" | "LINE_MANAGER" | "MANAGER_CHAIN" | "ROLE_BRANCHES" | "MANAGER_LIMIT" | "SUB_CHAINS";
  managerDepth?: number | null;
  branchRoleIds?: readonly string[];
  /** SUB_CHAINS: the branches as the rule defines them (see sub-chains.ts). */
  subChains?: unknown;
  /** MANAGER_LIMIT: only the manager whose limit covers the amount approves. */
  finalApproverOnly?: boolean;
};

/** A level as it applies to one request: numbered 1..n in order. */
export type ChainLevel = {
  levelNo: number;
  name: string;
  roleId: string | null;
  userIds: readonly string[];
  mode: LevelMode;
  /** Parallel branches: one approver from each of these roles completes the level. */
  branchRoleIds?: readonly string[];
  /** Parallel sub-chains: each branch's steps with their approvers (see sub-chains.ts). */
  subChains?: ResolvedBranch[];
};

/** A level after amount bands are applied, before its approvers are worked out (see routing.ts). */
export type TypedLevel = Omit<ChainLevel, "subChains"> &
  Pick<LevelDefinition, "approverType" | "managerDepth" | "subChains" | "finalApproverOnly">;

/**
 * Who a level (or a single-level request) is addressed to: holders of a role, named users, or
 * the holders of any of the branch roles of a parallel level.
 */
export type ApproverTarget = { roleId: string | null; userIds: readonly string[]; branchRoleIds?: readonly string[] };

/** One way a person may act on a request: as themselves, or as a delegate of an absent approver. */
export type Identity = {
  /** The person whose approval right is used (the delegator when acting as a delegate). */
  userId: string;
  userName: string;
  /** Their role in the company. */
  roleId: string | null;
  /** True when the actor holds full access ("*"), which may decide any level, as before chains. */
  fullAccess?: boolean;
  /** Set when the actor uses someone else's approval right. */
  delegated?: boolean;
};

/**
 * The levels that apply to a document of `amount`, renumbered 1..n. Level 1 always applies (it
 * is the rule's own threshold); a later level applies once the amount reaches its band.
 */
export function levelsForAmount(levels: readonly LevelDefinition[], amount: DecimalInput): TypedLevel[] {
  const value = D(amount);
  const ordered = [...levels].sort((a, b) => a.levelNo - b.levelNo);
  return ordered
    .filter((level, index) => index === 0 || value.greaterThanOrEqualTo(D(level.minAmount)))
    .map((level, index) => ({
      levelNo: index + 1,
      name: level.name,
      roleId: level.roleId,
      userIds: level.userIds,
      mode: level.mode,
      approverType: level.approverType,
      managerDepth: level.managerDepth,
      branchRoleIds: level.branchRoleIds,
      subChains: level.subChains,
      finalApproverOnly: level.finalApproverOnly,
    }));
}

/**
 * The target of a raised step (its role, named users and branch roles). A step of parallel
 * sub-chains is addressed to the approvers of each branch's current step (from its decisions).
 */
export function stepTarget(step: {
  roleId: string | null;
  userIds: readonly string[];
  branchRoleIds?: readonly string[];
  subChains?: unknown;
  decisions?: readonly BranchDecision[];
}): ApproverTarget {
  const branches = readBranches(step.subChains);
  if (branches) return subChainTarget(branches, step.decisions ?? []);
  return { roleId: step.roleId, userIds: step.userIds, branchRoleIds: step.branchRoleIds ?? [] };
}

/** True when `identity` is one of the approvers `target` is addressed to. */
export function qualifies(target: ApproverTarget, identity: Identity): boolean {
  if (identity.fullAccess && !identity.delegated) return true;
  if (target.userIds.includes(identity.userId)) return true;
  if (identity.roleId !== null && (target.branchRoleIds ?? []).includes(identity.roleId)) return true;
  return target.roleId !== null && identity.roleId === target.roleId;
}

/**
 * The branch an approval counts for on a parallel level: the approver's own role, or, for a full
 * administrator (who may decide any level), the first branch still waiting. Null on other levels.
 */
export function branchFor(
  branchRoleIds: readonly string[],
  done: readonly string[],
  identity: Pick<Identity, "roleId">,
): string | null {
  if (branchRoleIds.length === 0) return null;
  if (identity.roleId !== null && branchRoleIds.includes(identity.roleId)) return identity.roleId;
  return branchRoleIds.find((roleId) => !done.includes(roleId)) ?? null;
}

/** True when a raised step has what it needs: every branch on a parallel level, else as levelComplete. */
export function stepComplete(
  step: { mode: LevelMode; requiredUserIds: readonly string[]; branchRoleIds?: readonly string[] },
  approvedBy: readonly string[],
  branchesDone: readonly string[],
): boolean {
  const branches = step.branchRoleIds ?? [];
  if (branches.length > 0) return branches.every((roleId) => branchesDone.includes(roleId));
  return levelComplete(step.mode, step.requiredUserIds, approvedBy);
}

/**
 * Who must approve an "all of" level: the named users, or the role's holders, minus anyone who
 * raised or prepared the document (they may not approve it). Empty means "any one" applies.
 */
export function requiredApprovers(
  target: ApproverTarget,
  roleHolders: readonly string[],
  excluded: readonly string[],
): string[] {
  const people = target.userIds.length > 0 ? target.userIds : roleHolders;
  return [...new Set(people)].filter((id) => !excluded.includes(id));
}

/** True when a level has the approvals it needs: one for "any one", every required person for "all of". */
export function levelComplete(mode: LevelMode, required: readonly string[], approvedBy: readonly string[]): boolean {
  if (approvedBy.length === 0) return false;
  if (mode === "ANY" || required.length === 0) return true;
  return required.every((id) => approvedBy.includes(id));
}

/** The required approvers of an "all of" level who have not approved yet. */
export function stillToApprove(required: readonly string[], approvedBy: readonly string[]): string[] {
  return required.filter((id) => !approvedBy.includes(id));
}

/**
 * Refusal when the people acting now (the actor and, as a delegate, the absent approver) also
 * approved the previous level and the rule does not allow one person on consecutive levels.
 */
export function consecutiveRefusal(
  previousApprovers: readonly string[],
  actingNow: readonly string[],
  allowed: boolean,
): string | null {
  if (allowed) return null;
  const repeat = actingNow.some((id) => previousApprovers.includes(id));
  return repeat ? "You approved the previous level of this request, so someone else has to approve this level." : null;
}
