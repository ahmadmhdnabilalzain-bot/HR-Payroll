import type { Role } from "../demo/state";

/**
 * The expense policy slice (EXP-011). Settings are versioned, newest
 * last, and nothing is edited in place. Amounts are whole fils (plain
 * integers, so the slice stays JSON-safe). Every action carries its own
 * date and author; nothing here reads a clock.
 */
export type OverLimit = "block" | "flag";

export interface PolicyRuleRow {
  category: string;
  /** A grade number, or null for every grade. */
  grade: number | null;
  perItemMax: number | null;
  monthlyMax: number | null;
  receiptAbove: number | null;
  overLimit: OverLimit;
}

export interface PolicyVersion {
  version: number;
  by: string;
  on: string;
  enabled: boolean;
  rules: PolicyRuleRow[];
}

export type ExceptionDecision = "signed-off" | "returned";

export interface PolicyException {
  key: string;
  claimId: string;
  decision: ExceptionDecision;
  /** Why it was signed off; empty for a return. */
  reason: string;
  by: string;
  on: string;
  role: Role;
}

export interface ExpPolicySlice {
  /** Newest last; the last entry is the policy in force. */
  expPolicy: PolicyVersion[];
  expExceptions: Record<string, PolicyException>;
}

export type ExpPolicyAction =
  | { type: "exp-policy-save"; by: string; on: string; enabled: boolean;
    rules: PolicyRuleRow[] }
  | { type: "exp-policy-exception"; key: string; claimId: string;
    decision: ExceptionDecision; reason: string; by: string; on: string;
    role: Role };

export const EXPPOLICY_INITIAL: ExpPolicySlice = { expPolicy: [],
  expExceptions: {} };

/** The setting in force: on, with no limits (neutral) until a version
 * is saved; only a possible duplicate is flagged by default. */
export const policyOf = (s: Pick<ExpPolicySlice, "expPolicy">):
  { enabled: boolean; rules: readonly PolicyRuleRow[]; version: number } => {
  const v = s.expPolicy.at(-1);
  return v === undefined ? { enabled: true, rules: [], version: 0 }
    : { enabled: v.enabled, rules: v.rules, version: v.version };
};

export function reduceExpPolicy<S extends ExpPolicySlice>(s: S,
  a: ExpPolicyAction): S {
  switch (a.type) {
    case "exp-policy-save":
      return { ...s, expPolicy: [...s.expPolicy, { version:
        s.expPolicy.length + 1, by: a.by, on: a.on, enabled: a.enabled,
      rules: a.rules.map((r) => ({ ...r })) }] };
    case "exp-policy-exception": {
      // A decided breach keeps its answer: a second action is ignored.
      if (s.expExceptions[a.key] !== undefined) return s;
      return { ...s, expExceptions: { ...s.expExceptions, [a.key]: {
        key: a.key, claimId: a.claimId, decision: a.decision,
        reason: a.decision === "signed-off" ? a.reason.trim() : "",
        by: a.by, on: a.on, role: a.role } } };
    }
  }
}
