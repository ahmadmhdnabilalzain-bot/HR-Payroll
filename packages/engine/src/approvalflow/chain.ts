import type { Fils } from "../money";
import { readBranches, subChainTarget, type BranchDecision,
  type ResolvedBranch } from "./subchains";
import { problem, type Problem } from "./types";

/**
 * Pure rules of multi-level chains: which levels apply to an amount, who
 * may decide a level, when a level is complete, and the "one person, two
 * consecutive levels" check. Roles are plain keys; the adapter maps them
 * to the host's roles and people.
 */
export type LevelMode = "ANY" | "ALL";
export type ApproverType = "FIXED" | "LINE_MANAGER" | "MANAGER_CHAIN" |
  "ROLE_BRANCHES" | "MANAGER_LIMIT" | "SUB_CHAINS";

export interface LevelDefinition {
  levelNo: number;
  name: string;
  roleId: string | null;
  userIds: readonly string[];
  mode: LevelMode;
  /** The level applies once the amount reaches this (fils). */
  minAmount: Fils;
  /** How approvers are found (routing.ts); absent means fixed. */
  approverType?: ApproverType | undefined;
  managerDepth?: number | null | undefined;
  branchRoleIds?: readonly string[] | undefined;
  /** SUB_CHAINS: the branches as the rule defines them. */
  subChains?: unknown | undefined;
  /** MANAGER_LIMIT: only the manager whose limit covers it approves. */
  finalApproverOnly?: boolean | undefined;
}

/** Why a routed level reads as it does (wording is in messages.ts). */
export type LevelNote = "NO_MANAGER" | "NO_LIMIT_MANAGER";

/** A level as it applies to one request: numbered 1..n in order. */
export interface ChainLevel {
  levelNo: number;
  name: string;
  roleId: string | null;
  userIds: readonly string[];
  mode: LevelMode;
  /** The manager this level was routed to, for the label. */
  person?: string | undefined;
  /** 2 and up: "n up" the reporting line. */
  up?: number | undefined;
  note?: LevelNote | undefined;
  /** Parallel branches: one approver per role completes the level. */
  branchRoleIds?: readonly string[] | undefined;
  /** Parallel sub-chains with each step's approvers. */
  subChains?: ResolvedBranch[] | undefined;
}

/** A level after amount bands, before its approvers are worked out. */
export type TypedLevel = Omit<ChainLevel, "subChains"> &
  Pick<LevelDefinition, "approverType" | "managerDepth" | "subChains" |
    "finalApproverOnly">;

/** Who a level is addressed to: a role, named users, or branch roles. */
export interface ApproverTarget {
  roleId: string | null;
  userIds: readonly string[];
  branchRoleIds?: readonly string[] | undefined;
}

/** One way a person may act: as themselves, or as a delegate. */
export interface Identity {
  /** Whose approval right is used (the delegator when delegated). */
  userId: string;
  roleId: string | null;
  /** Full access may decide any level, but not via a delegated right. */
  fullAccess?: boolean | undefined;
  delegated?: boolean | undefined;
}

/**
 * The levels that apply to `amount`, renumbered 1..n. Level 1 always
 * applies; a later level applies once the amount reaches its band.
 */
export function levelsForAmount(
  levels: readonly LevelDefinition[],
  amount: Fils,
): TypedLevel[] {
  const ordered = [...levels].sort((a, b) => a.levelNo - b.levelNo);
  return ordered
    .filter((level, index) => index === 0 || amount >= level.minAmount)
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

/** The target of a raised step; sub-chains address each branch's step. */
export function stepTarget(step: {
  roleId: string | null;
  userIds: readonly string[];
  branchRoleIds?: readonly string[] | undefined;
  subChains?: unknown | undefined;
  decisions?: readonly BranchDecision[];
}): ApproverTarget {
  const branches = readBranches(step.subChains);
  if (branches) return subChainTarget(branches, step.decisions ?? []);
  return { roleId: step.roleId, userIds: step.userIds,
    branchRoleIds: step.branchRoleIds ?? [] };
}

/** True when `identity` is one of the approvers `target` names. */
export function qualifies(target: ApproverTarget, who: Identity): boolean {
  if (who.fullAccess && !who.delegated) return true;
  if (target.userIds.includes(who.userId)) return true;
  const branch = target.branchRoleIds ?? [];
  if (who.roleId !== null && branch.includes(who.roleId)) return true;
  return target.roleId !== null && who.roleId === target.roleId;
}

/**
 * The branch an approval counts for on a parallel level: the approver's
 * own role, or for full access the first branch still waiting.
 */
export function branchFor(
  branchRoleIds: readonly string[],
  done: readonly string[],
  who: Pick<Identity, "roleId">,
): string | null {
  if (branchRoleIds.length === 0) return null;
  if (who.roleId !== null && branchRoleIds.includes(who.roleId)) {
    return who.roleId;
  }
  return branchRoleIds.find((roleId) => !done.includes(roleId)) ?? null;
}

/** True when every branch of a parallel level, else the level, is done. */
export function stepComplete(
  step: { mode: LevelMode; requiredUserIds: readonly string[];
    branchRoleIds?: readonly string[] },
  approvedBy: readonly string[],
  branchesDone: readonly string[],
): boolean {
  const branches = step.branchRoleIds ?? [];
  if (branches.length > 0) {
    return branches.every((roleId) => branchesDone.includes(roleId));
  }
  return levelComplete(step.mode, step.requiredUserIds, approvedBy);
}

/**
 * Who must approve an "all of" level: the named users, or the role's
 * holders, minus anyone who raised or prepared the document.
 */
export function requiredApprovers(
  target: ApproverTarget,
  roleHolders: readonly string[],
  excluded: readonly string[],
): string[] {
  const people = target.userIds.length > 0 ? target.userIds : roleHolders;
  return [...new Set(people)].filter((id) => !excluded.includes(id));
}

/** One approval for "any one"; every required person for "all of". */
export function levelComplete(
  mode: LevelMode,
  required: readonly string[],
  approvedBy: readonly string[],
): boolean {
  if (approvedBy.length === 0) return false;
  if (mode === "ANY" || required.length === 0) return true;
  return required.every((id) => approvedBy.includes(id));
}

/** The required approvers of an "all of" level still to approve. */
export function stillToApprove(
  required: readonly string[],
  approvedBy: readonly string[],
): string[] {
  return required.filter((id) => !approvedBy.includes(id));
}

/**
 * A refusal when the people acting now (the actor and, as a delegate,
 * the absent approver) also approved the previous level and the rule
 * does not allow one person on consecutive levels.
 */
export function consecutiveRefusal(
  previousApprovers: readonly string[],
  actingNow: readonly string[],
  allowed: boolean,
): Problem | null {
  if (allowed) return null;
  const repeat = actingNow.some((id) => previousApprovers.includes(id));
  return repeat ? problem("CONSECUTIVE_LEVEL") : null;
}
