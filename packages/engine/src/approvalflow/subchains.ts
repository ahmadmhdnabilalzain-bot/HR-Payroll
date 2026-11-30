import { MAX_BRANCHES, MAX_STEPS } from "./rules";
import { flowError, problem } from "./types";
import type { ApproverTarget } from "./chain";

/**
 * Full parallel sub-chains: a level made of branches that run at the
 * same time, each with its own steps in order. The level is complete
 * when every branch has approved its last step; a rejection anywhere
 * rejects the request. The rule stores definitions, the request stores
 * the branches with approvers worked out, progress is read from the
 * decisions.
 */
export interface SubStepDef {
  name: string;
  approverType: "FIXED" | "LINE_MANAGER" | "MANAGER_LIMIT";
  roleId: string | null;
  userIds: string[];
  /** LINE_MANAGER: how far up (1 = line manager). */
  managerDepth: number;
  finalApproverOnly?: boolean | undefined;
  /** Where the branch goes when it waits too long at this step. */
  escalateRoleId?: string | null | undefined;
}
export interface SubChainDef { name: string; steps: SubStepDef[] }

export interface ResolvedSubStep {
  name: string;
  roleId: string | null;
  userIds: string[];
  escalateRoleId?: string | null | undefined;
  /** Set once overdue: sent to its escalation role, or passed over. */
  escalated?: "ROLE" | "SKIPPED" | undefined;
  /** Routing notes, as for a chain level. */
  person?: string | undefined;
  note?: "NO_MANAGER" | "NO_LIMIT_MANAGER" | undefined;
  up?: number | undefined;
}
export interface ResolvedBranch { name: string; steps: ResolvedSubStep[] }

/** A decision on a sub-chain level (its branch and step). */
export interface BranchDecision {
  branchNo: number | null;
  branchSeq: number | null;
  approved: boolean;
}

type Raw = Record<string, unknown>;
const TYPES = ["FIXED", "LINE_MANAGER", "MANAGER_LIMIT"];
const idOrNull = (v: unknown) => typeof v === "string" && v ? v : null;

function parseStep(raw: unknown, branch: string): SubStepDef {
  const r = (raw ?? {}) as Raw;
  const name = typeof r.name === "string" ? r.name.trim() : "";
  if (name === "" || name.length > 80) {
    throw flowError(problem("SUB_STEP_NAME"));
  }
  const type = r.approverType === undefined ? "FIXED" : r.approverType;
  if (!TYPES.includes(type as string)) {
    throw flowError(problem("SUB_STEP_SHAPE", { step: name }));
  }
  const userIds = Array.isArray(r.userIds) ? r.userIds : [];
  const people = userIds.every((u) => typeof u === "string" && u !== "");
  if (!people || userIds.length > 20) {
    throw flowError(problem("SUB_STEP_SHAPE", { step: name }));
  }
  const depth = r.managerDepth === undefined ? 1 : Number(r.managerDepth);
  if (!Number.isInteger(depth) || depth < 1 || depth > 5) {
    throw flowError(problem("SUB_STEP_SHAPE", { step: name }));
  }
  const roleId = idOrNull(r.roleId);
  if (type === "FIXED" && (roleId !== null) === (userIds.length > 0)) {
    throw flowError(problem("SUB_STEP_APPROVER", { step: name, branch }));
  }
  return { name, approverType: type as SubStepDef["approverType"], roleId,
    userIds: userIds as string[], managerDepth: depth,
    finalApproverOnly: r.finalApproverOnly === true ? true : undefined,
    escalateRoleId: idOrNull(r.escalateRoleId) };
}

function parseBranch(raw: unknown): SubChainDef {
  const r = (raw ?? {}) as Raw;
  const name = typeof r.name === "string" ? r.name.trim() : "";
  if (name === "" || name.length > 80) {
    throw flowError(problem("SUB_BRANCH_NAME"));
  }
  const steps = Array.isArray(r.steps) ? r.steps : [];
  if (steps.length === 0) throw flowError(problem("SUB_BRANCH_EMPTY"));
  if (steps.length > MAX_STEPS) {
    throw flowError(problem("SUB_STEPS_MAX", { max: String(MAX_STEPS) }));
  }
  return { name, steps: steps.map((s) => parseStep(s, name)) };
}

/** The branches of a rule level, checked; throws an EngineError. */
export function parseSubChainDefs(raw: unknown): SubChainDef[] {
  if (!Array.isArray(raw) || raw.length < 2) {
    throw flowError(problem("SUB_BRANCHES_MIN"));
  }
  if (raw.length > MAX_BRANCHES) {
    throw flowError(problem("SUB_BRANCHES_MAX",
      { max: String(MAX_BRANCHES) }));
  }
  return raw.map(parseBranch);
}

/** The branches stored on a rule level, or none (never throws). */
export function readSubChainDefs(raw: unknown): SubChainDef[] {
  try {
    return parseSubChainDefs(raw);
  } catch {
    return [];
  }
}

/** The resolved branches stored on a raised step, or null. No throw. */
export function readBranches(raw: unknown): ResolvedBranch[] | null {
  if (!Array.isArray(raw) || raw.length === 0) return null;
  const branches = raw.filter((b): b is ResolvedBranch =>
    typeof b === "object" && b !== null &&
    Array.isArray((b as ResolvedBranch).steps) &&
    (b as ResolvedBranch).steps.length > 0);
  return branches.length > 0 ? branches : null;
}

/** How many steps of each branch are done (the step it waits at). */
export function branchPositions(
  branches: readonly ResolvedBranch[],
  decisions: readonly BranchDecision[],
): number[] {
  return branches.map((branch, branchNo) => {
    const done = new Set(decisions
      .filter((d) => d.approved && d.branchNo === branchNo &&
        d.branchSeq !== null).map((d) => d.branchSeq));
    let position = 0;
    // A step passed over by escalation counts as done.
    while (position < branch.steps.length &&
      (done.has(position) ||
        branch.steps[position]?.escalated === "SKIPPED")) {
      position += 1;
    }
    return position;
  });
}

export interface PendingSubStep {
  branchNo: number;
  seq: number;
  branch: string;
  step: ResolvedSubStep;
}

/** The step each unfinished branch waits at. */
export function pendingSubSteps(
  branches: readonly ResolvedBranch[],
  decisions: readonly BranchDecision[],
): PendingSubStep[] {
  const positions = branchPositions(branches, decisions);
  return branches.flatMap((branch, branchNo) => {
    const seq = positions[branchNo] ?? 0;
    const step = branch.steps[seq];
    return step === undefined ? []
      : [{ branchNo, seq, branch: branch.name, step }];
  });
}

/** True when every branch has approved its last step. */
export function subChainsComplete(
  branches: readonly ResolvedBranch[],
  decisions: readonly BranchDecision[],
): boolean {
  return pendingSubSteps(branches, decisions).length === 0;
}

/** Who the level waits for now: every branch's current step. */
export function subChainTarget(
  branches: readonly ResolvedBranch[],
  decisions: readonly BranchDecision[],
): ApproverTarget {
  const pending = pendingSubSteps(branches, decisions);
  return {
    roleId: null,
    userIds: [...new Set(pending.flatMap((p) => p.step.userIds))],
    branchRoleIds: [...new Set(pending.flatMap((p) =>
      p.step.roleId ? [p.step.roleId] : []))],
  };
}
