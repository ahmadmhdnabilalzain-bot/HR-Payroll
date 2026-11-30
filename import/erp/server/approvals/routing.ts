/**
 * Pure routing of approval levels by type: the requester's line manager and the reporting line
 * above them, parallel branches by role, and fixed roles or people. Kept free of database imports
 * so it can be unit-tested; `managers.ts` loads the reporting line and passes it in.
 */
import type { ChainLevel, LevelMode, TypedLevel } from "./chain";
import { readSubChainDefs, type ResolvedBranch, type ResolvedSubStep, type SubStepDef } from "./sub-chains";

/**
 * Who reports to whom, by user id: the employee record's manager first, else the membership's
 * "reports to". Only people who may approve in the company (active, with a role there) are in `eligible`.
 */
export type ReportingLine = {
  managerOf: ReadonlyMap<string, string>;
  eligible: ReadonlySet<string>;
};

/** Longest reporting line walked, so a loop in the data (A reports to B, B to A) cannot hang. */
export const MAX_WALK = 12;

/**
 * Managers above `userId`, nearest first, at most `count`. People who may not approve the
 * document (the requester and preparer) or cannot approve in the company are passed over, and
 * the walk continues to their own manager.
 */
export function managersUp(line: ReportingLine, userId: string, count: number, excluded: readonly string[]): string[] {
  const found: string[] = [];
  const seen = new Set([userId]);
  let current = line.managerOf.get(userId);
  for (let step = 0; current && step < MAX_WALK && found.length < count; step += 1) {
    if (seen.has(current)) break;
    seen.add(current);
    if (line.eligible.has(current) && !excluded.includes(current)) found.push(current);
    current = line.managerOf.get(current);
  }
  return found;
}

export type RoutingInput = {
  line: ReportingLine;
  /** Whose reporting line is followed: the person who submitted the document. */
  requesterId: string;
  /** People who may never approve this document (requester and preparer). */
  excluded: readonly string[];
  /** The rule's own role: used when a manager level finds nobody and the level names no fallback role. */
  fallbackRoleId: string;
  /** Display names for manager levels, by user id. */
  nameOf?: ReadonlyMap<string, string>;
  /** The document's amount (AED), for levels that go up to the manager whose limit covers it. */
  amount?: number;
  /** The most a person may approve alone for this document type (role, position or grade), or null. */
  limitOf?: (userId: string) => number | null;
};

/** A level addressed to one manager, named after the level and the person. */
function managerLevel(level: TypedLevel, userId: string, input: RoutingInput, suffix: string): ChainLevel {
  const person = input.nameOf?.get(userId);
  return {
    levelNo: 0,
    name: `${level.name}${suffix}${person ? `: ${person}` : ""}`,
    roleId: null,
    userIds: [userId],
    mode: "ANY",
  };
}

/** The fallback when a manager level finds nobody: the level's role, else the rule's role. */
function fallbackLevel(level: TypedLevel, input: RoutingInput): ChainLevel {
  return {
    levelNo: 0,
    name: `${level.name} (no manager on record)`,
    roleId: level.roleId ?? input.fallbackRoleId,
    userIds: [],
    mode: "ANY",
  };
}

/**
 * Up the reporting line until a manager whose approval limit covers the amount: every manager on the
 * way approves in turn, or only that manager when the level says so. Nobody high enough: the fallback.
 */
export function limitLevels(level: TypedLevel, input: RoutingInput): ChainLevel[] {
  const chain = managersUp(input.line, input.requesterId, MAX_WALK, input.excluded);
  const amount = input.amount ?? 0;
  const covering = chain.findIndex((userId) => (input.limitOf?.(userId) ?? -1) >= amount);
  if (covering < 0)
    return [{ ...fallbackLevel(level, input), name: `${level.name} (no manager with a high enough limit)` }];
  const approvers = level.finalApproverOnly ? [chain[covering]] : chain.slice(0, covering + 1);
  return approvers.map((userId, index) =>
    managerLevel(level, userId, input, approvers.length > 1 && index > 0 ? ` (${index + 1} up)` : ""),
  );
}

/** One manager step of a branch: the manager that far up, else the step's role. */
function managerSubStep(step: SubStepDef, input: RoutingInput): ResolvedSubStep {
  const chain = managersUp(input.line, input.requesterId, step.managerDepth, input.excluded);
  const manager = chain.length === step.managerDepth ? chain[step.managerDepth - 1] : undefined;
  if (manager) {
    const person = input.nameOf?.get(manager);
    return { name: person ? `${step.name}: ${person}` : step.name, roleId: null, userIds: [manager] };
  }
  return { name: `${step.name} (no manager on record)`, roleId: step.roleId ?? input.fallbackRoleId, userIds: [] };
}

/** An "up to the limit" step of a branch: one step per manager on the way, or only the covering one (gap AC-4). */
function limitSubSteps(step: SubStepDef, input: RoutingInput): ResolvedSubStep[] {
  const typed: TypedLevel = {
    levelNo: 0,
    name: step.name,
    roleId: step.roleId,
    userIds: [],
    mode: "ANY",
    finalApproverOnly: step.finalApproverOnly,
  };
  return limitLevels(typed, input).map((level) => ({
    name: level.name,
    roleId: level.roleId,
    userIds: [...level.userIds],
  }));
}

/** Parallel sub-chains with each step's approvers worked out; a manager step without a manager falls back to its role. */
export function subChainLevel(level: TypedLevel, input: RoutingInput): ChainLevel {
  const branches: ResolvedBranch[] = readSubChainDefs(level.subChains).map((branch) => ({
    name: branch.name,
    steps: branch.steps.flatMap((step) => {
      const escalateRoleId = step.escalateRoleId ?? null;
      const resolved =
        step.approverType === "LINE_MANAGER"
          ? [managerSubStep(step, input)]
          : step.approverType === "MANAGER_LIMIT"
            ? limitSubSteps(step, input)
            : [{ name: step.name, roleId: step.roleId, userIds: step.userIds }];
      return resolved.map((r) => (escalateRoleId ? { ...r, escalateRoleId } : r));
    }),
  }));
  return { levelNo: 0, name: level.name, roleId: null, userIds: [], mode: "ANY", subChains: branches };
}

/** The level(s) one typed level becomes: manager levels may become several, or a fallback. */
function expandLevel(level: TypedLevel, input: RoutingInput): ChainLevel[] {
  const depth = Math.max(1, level.managerDepth ?? 1);
  const mode: LevelMode = level.mode;
  switch (level.approverType ?? "FIXED") {
    case "LINE_MANAGER": {
      const chain = managersUp(input.line, input.requesterId, depth, input.excluded);
      const manager = chain.length === depth ? chain[depth - 1] : undefined;
      return [manager ? managerLevel(level, manager, input, "") : fallbackLevel(level, input)];
    }
    case "MANAGER_CHAIN": {
      const chain = managersUp(input.line, input.requesterId, depth, input.excluded);
      if (chain.length === 0) return [fallbackLevel(level, input)];
      return chain.map((userId, index) => managerLevel(level, userId, input, index === 0 ? "" : ` (${index + 1} up)`));
    }
    case "MANAGER_LIMIT":
      return limitLevels(level, input);
    case "SUB_CHAINS":
      return [subChainLevel(level, input)];
    case "ROLE_BRANCHES":
      return [
        {
          levelNo: 0,
          name: level.name,
          roleId: null,
          userIds: [],
          mode: "ALL",
          branchRoleIds: [...(level.branchRoleIds ?? [])],
        },
      ];
    default:
      return [{ levelNo: 0, name: level.name, roleId: level.roleId, userIds: level.userIds, mode }];
  }
}

/** Works out the approvers of every level and numbers the resulting chain 1..n. */
export function routeLevels(levels: readonly TypedLevel[], input: RoutingInput): ChainLevel[] {
  return levels.flatMap((level) => expandLevel(level, input)).map((level, index) => ({ ...level, levelNo: index + 1 }));
}
