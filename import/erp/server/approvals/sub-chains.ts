/**
 * Full parallel sub-chains (Oracle AME parallel approval groups, SAP workflow parallel branches): a
 * level made of branches that run at the same time, each with its own steps in order, e.g.
 * "Department head → Project director" beside "Finance officer → Finance manager". The level is
 * complete when every branch has approved its last step; a rejection anywhere rejects the request.
 * Pure, so the rules are unit-tested: the rule stores the definitions, the request stores the
 * branches with their approvers worked out, and progress is read from the decisions.
 */
import { z } from "zod";
import type { ApproverTarget } from "./chain";

export const MAX_SUB_BRANCHES = 6;
export const MAX_SUB_STEPS = 6;

/** One step of a branch as the rule defines it. */
export type SubStepDef = {
  name: string;
  /** MANAGER_LIMIT: up the requester's line until a manager whose approval limit covers the amount (gap AC-4). */
  approverType: "FIXED" | "LINE_MANAGER" | "MANAGER_LIMIT";
  roleId: string | null;
  userIds: string[];
  /** LINE_MANAGER: how far up (1 = line manager). */
  managerDepth: number;
  /** MANAGER_LIMIT: only the manager whose limit covers the amount approves, not everyone on the way. */
  finalApproverOnly?: boolean;
  /** When the branch waits too long at this step, it goes to this role instead of holding up the level. */
  escalateRoleId?: string | null;
};
export type SubChainDef = { name: string; steps: SubStepDef[] };

/** A step with its approvers worked out when the request was raised. */
export type ResolvedSubStep = {
  name: string;
  roleId: string | null;
  userIds: string[];
  /** Role the step goes to when its branch is overdue (gap AC-4, per-branch escalation). */
  escalateRoleId?: string | null;
  /** Set once the overdue step was escalated: to its escalation role, or passed over for the next step. */
  escalated?: "ROLE" | "SKIPPED";
};
export type ResolvedBranch = { name: string; steps: ResolvedSubStep[] };

/** A decision on a sub-chain level (its branch and step), as stored on ApprovalDecision. */
export type BranchDecision = { branchNo: number | null; branchSeq: number | null; approved: boolean };

const stepSchema = z.object({
  name: z.string().trim().min(1, "Give every step of a branch a name.").max(80),
  approverType: z.enum(["FIXED", "LINE_MANAGER", "MANAGER_LIMIT"]).default("FIXED"),
  roleId: z
    .string()
    .nullish()
    .transform((v) => v || null),
  userIds: z.array(z.string().min(1)).max(20).default([]),
  managerDepth: z.coerce.number().int().min(1).max(5).default(1),
  finalApproverOnly: z.boolean().optional(),
  escalateRoleId: z
    .string()
    .nullish()
    .transform((v) => v || null),
});
const branchSchema = z.object({
  name: z.string().trim().min(1, "Give every branch a name, for example “Finance”.").max(80),
  steps: z
    .array(stepSchema)
    .min(1, "Every branch needs at least one step.")
    .max(MAX_SUB_STEPS, `A branch can have at most ${MAX_SUB_STEPS} steps.`),
});
const defsSchema = z
  .array(branchSchema)
  .min(2, "Parallel sub-chains need at least two branches.")
  .max(MAX_SUB_BRANCHES, `A level can have at most ${MAX_SUB_BRANCHES} branches.`);

/** The branches of a rule level, checked; throws an Error with the message to show when invalid. */
export function parseSubChainDefs(raw: unknown): SubChainDef[] {
  const parsed = defsSchema.safeParse(raw);
  if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "The parallel branches are incomplete.");
  for (const branch of parsed.data) {
    for (const step of branch.steps) {
      if (step.approverType === "FIXED" && Boolean(step.roleId) === step.userIds.length > 0) {
        throw new Error(`Step “${step.name}” of ${branch.name} needs either an approving role or named people.`);
      }
    }
  }
  return parsed.data;
}

/** The branches stored on a rule level, or none when they no longer read (never throws). */
export function readSubChainDefs(raw: unknown): SubChainDef[] {
  try {
    return parseSubChainDefs(raw);
  } catch {
    return [];
  }
}

/** The resolved branches stored on a raised step, or null when the step has none. Never throws. */
export function readBranches(raw: unknown): ResolvedBranch[] | null {
  if (!Array.isArray(raw) || raw.length === 0) return null;
  const branches = raw.filter(
    (b): b is ResolvedBranch =>
      typeof b === "object" &&
      b !== null &&
      Array.isArray((b as ResolvedBranch).steps) &&
      (b as ResolvedBranch).steps.length > 0,
  );
  return branches.length > 0 ? branches : null;
}

/** How many steps of each branch are approved (the index of the step each branch waits at). */
export function branchPositions(branches: readonly ResolvedBranch[], decisions: readonly BranchDecision[]): number[] {
  return branches.map((branch, branchNo) => {
    const done = new Set(
      decisions.filter((d) => d.approved && d.branchNo === branchNo && d.branchSeq !== null).map((d) => d.branchSeq),
    );
    let position = 0;
    // A step passed over by escalation counts as done for the branch's position.
    while (position < branch.steps.length && (done.has(position) || branch.steps[position].escalated === "SKIPPED")) {
      position += 1;
    }
    return position;
  });
}

export type PendingSubStep = { branchNo: number; seq: number; branch: string; step: ResolvedSubStep };

/** The step each unfinished branch waits at. */
export function pendingSubSteps(
  branches: readonly ResolvedBranch[],
  decisions: readonly BranchDecision[],
): PendingSubStep[] {
  const positions = branchPositions(branches, decisions);
  return branches.flatMap((branch, branchNo) => {
    const seq = positions[branchNo];
    return seq < branch.steps.length ? [{ branchNo, seq, branch: branch.name, step: branch.steps[seq] }] : [];
  });
}

/** True when every branch has approved its last step. */
export function subChainsComplete(branches: readonly ResolvedBranch[], decisions: readonly BranchDecision[]): boolean {
  return pendingSubSteps(branches, decisions).length === 0;
}

/** Who the level waits for now: the approvers of every branch's current step, for the inbox and reminders. */
export function subChainTarget(
  branches: readonly ResolvedBranch[],
  decisions: readonly BranchDecision[],
): ApproverTarget {
  const pending = pendingSubSteps(branches, decisions);
  return {
    roleId: null,
    userIds: [...new Set(pending.flatMap((p) => p.step.userIds))],
    branchRoleIds: [...new Set(pending.flatMap((p) => (p.step.roleId ? [p.step.roleId] : [])))],
  };
}

/** "Finance: Finance officer → Finance manager; Projects: Department head" for the rule page and history. */
export function branchesText(
  branches: ReadonlyArray<{ name: string; steps: ReadonlyArray<{ name: string }> }>,
): string {
  return branches.map((b) => `${b.name}: ${b.steps.map((s) => s.name).join(" → ")}`).join("; ");
}
