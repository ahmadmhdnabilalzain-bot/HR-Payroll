import type { ChainLevel, LevelMode, TypedLevel } from "./chain";
import { MAX_WALK } from "./rules";
import { readSubChainDefs, type ResolvedBranch, type ResolvedSubStep,
  type SubStepDef } from "./subchains";
import type { Fils } from "../money";

/**
 * Pure routing of levels by type: the requester's line manager and the
 * reporting line above them, parallel branches by role, and fixed roles
 * or people. The adapter loads the reporting line and passes it in.
 */
export interface ReportingLine {
  managerOf: ReadonlyMap<string, string>;
  /** People who may approve in the company (active, with a role). */
  eligible: ReadonlySet<string>;
}

export interface RoutingInput {
  line: ReportingLine;
  /** Whose reporting line is followed: who submitted the document. */
  requesterId: string;
  /** People who may never approve this document. */
  excluded: readonly string[];
  /** Used when a manager level finds nobody and names no role. */
  fallbackRoleId: string;
  /** The document's amount, for levels that go up to a limit. */
  amount?: Fils;
  /** The most a person may approve alone for this document, or null. */
  limitOf?: (userId: string) => Fils | null;
}

/**
 * Managers above `userId`, nearest first, at most `count`. People who
 * may not approve the document or cannot approve in the company are
 * passed over and the walk goes on to their own manager.
 */
export function managersUp(
  line: ReportingLine,
  userId: string,
  count: number,
  excluded: readonly string[],
): string[] {
  const found: string[] = [];
  const seen = new Set([userId]);
  let current = line.managerOf.get(userId);
  for (let n = 0; current && n < MAX_WALK && found.length < count; n += 1) {
    if (seen.has(current)) break;
    seen.add(current);
    if (line.eligible.has(current) && !excluded.includes(current)) {
      found.push(current);
    }
    current = line.managerOf.get(current);
  }
  return found;
}

function managerLevel(level: TypedLevel, userId: string, up?: number)
  : ChainLevel {
  return { levelNo: 0, name: level.name, roleId: null, userIds: [userId],
    mode: "ANY", person: userId, up };
}

function fallbackLevel(
  level: TypedLevel,
  input: RoutingInput,
  note: ChainLevel["note"] = "NO_MANAGER",
): ChainLevel {
  return { levelNo: 0, name: level.name, note,
    roleId: level.roleId ?? input.fallbackRoleId, userIds: [],
    mode: "ANY" };
}

/**
 * Up the reporting line until a manager whose limit covers the amount:
 * every manager on the way approves in turn, or only that manager when
 * the level says so. Nobody high enough: the fallback.
 */
export function limitLevels(level: TypedLevel, input: RoutingInput)
  : ChainLevel[] {
  const chain = managersUp(input.line, input.requesterId, MAX_WALK,
    input.excluded);
  const amount = input.amount ?? 0n;
  const covering = chain.findIndex(
    (userId) => (input.limitOf?.(userId) ?? -1n) >= amount);
  if (covering < 0) {
    return [fallbackLevel(level, input, "NO_LIMIT_MANAGER")];
  }
  const approvers = level.finalApproverOnly ? [chain[covering]!]
    : chain.slice(0, covering + 1);
  return approvers.map((userId, i) =>
    managerLevel(level, userId, approvers.length > 1 && i > 0 ? i + 1
      : undefined));
}

function managerSubStep(step: SubStepDef, input: RoutingInput)
  : ResolvedSubStep {
  const chain = managersUp(input.line, input.requesterId,
    step.managerDepth, input.excluded);
  const manager = chain.length === step.managerDepth
    ? chain[step.managerDepth - 1] : undefined;
  if (manager) {
    return { name: step.name, roleId: null, userIds: [manager],
      person: manager };
  }
  return { name: step.name, note: "NO_MANAGER",
    roleId: step.roleId ?? input.fallbackRoleId, userIds: [] };
}

function limitSubSteps(step: SubStepDef, input: RoutingInput)
  : ResolvedSubStep[] {
  const typed: TypedLevel = { levelNo: 0, name: step.name,
    roleId: step.roleId, userIds: [], mode: "ANY",
    finalApproverOnly: step.finalApproverOnly };
  return limitLevels(typed, input).map((l) => ({
    name: l.name, roleId: l.roleId, userIds: [...l.userIds],
    person: l.person, up: l.up, note: l.note }));
}

function resolveStep(step: SubStepDef, input: RoutingInput)
  : ResolvedSubStep[] {
  const escalate = step.escalateRoleId ?? null;
  const resolved = step.approverType === "LINE_MANAGER"
    ? [managerSubStep(step, input)]
    : step.approverType === "MANAGER_LIMIT" ? limitSubSteps(step, input)
      : [{ name: step.name, roleId: step.roleId, userIds: step.userIds }];
  return resolved.map((r) => escalate ? { ...r, escalateRoleId: escalate }
    : r);
}

/** Parallel sub-chains with each step's approvers worked out. */
export function subChainLevel(level: TypedLevel, input: RoutingInput)
  : ChainLevel {
  const branches: ResolvedBranch[] = readSubChainDefs(level.subChains)
    .map((b) => ({ name: b.name,
      steps: b.steps.flatMap((s) => resolveStep(s, input)) }));
  return { levelNo: 0, name: level.name, roleId: null, userIds: [],
    mode: "ANY", subChains: branches };
}

/** The level(s) one typed level becomes. */
function expandLevel(level: TypedLevel, input: RoutingInput): ChainLevel[] {
  const depth = Math.max(1, level.managerDepth ?? 1);
  const mode: LevelMode = level.mode;
  const walk = () => managersUp(input.line, input.requesterId, depth,
    input.excluded);
  switch (level.approverType ?? "FIXED") {
    case "LINE_MANAGER": {
      const chain = walk();
      const manager = chain.length === depth ? chain[depth - 1] : undefined;
      return [manager ? managerLevel(level, manager)
        : fallbackLevel(level, input)];
    }
    case "MANAGER_CHAIN": {
      const chain = walk();
      if (chain.length === 0) return [fallbackLevel(level, input)];
      return chain.map((id, i) =>
        managerLevel(level, id, i === 0 ? undefined : i + 1));
    }
    case "MANAGER_LIMIT":
      return limitLevels(level, input);
    case "SUB_CHAINS":
      return [subChainLevel(level, input)];
    case "ROLE_BRANCHES":
      return [{ levelNo: 0, name: level.name, roleId: null, userIds: [],
        mode: "ALL", branchRoleIds: [...(level.branchRoleIds ?? [])] }];
    default:
      return [{ levelNo: 0, name: level.name, roleId: level.roleId,
        userIds: level.userIds, mode }];
  }
}

/** Works out the approvers of every level; numbers the chain 1..n. */
export function routeLevels(
  levels: readonly TypedLevel[],
  input: RoutingInput,
): ChainLevel[] {
  return levels.flatMap((l) => expandLevel(l, input))
    .map((level, index) => ({ ...level, levelNo: index + 1 }));
}
