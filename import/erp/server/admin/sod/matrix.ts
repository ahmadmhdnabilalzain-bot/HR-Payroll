/**
 * Pure rules of the segregation-of-duties matrix: which rule pairs a set of rights breaks, which
 * conflicts a change of access adds, and whether the change may go ahead (warn with a reason,
 * block unless a system administrator accepts it with a reason). Kept free of database imports
 * so it can be unit-tested.
 *
 * A right is a permission key ("purchase.pay") or an approval right ("approve:JOURNAL_VOUCHER",
 * held by whoever an approval rule or default approver sends that document type to). "*" (full
 * access) holds every right.
 */

export const APPROVE_PREFIX = "approve:";

export type SodRuleLite = {
  id: string;
  name: string;
  leftKey: string;
  rightKey: string;
  action: "WARN" | "BLOCK";
  isActive: boolean;
};

/** True when the rights include `key`, directly or through full access. */
export function holds(rights: ReadonlySet<string>, key: string): boolean {
  return rights.has("*") || rights.has(key);
}

/** The active rules whose both sides are held. */
export function conflictsIn<T extends SodRuleLite>(rights: ReadonlySet<string>, rules: readonly T[]): T[] {
  return rules.filter((r) => r.isActive && holds(rights, r.leftKey) && holds(rights, r.rightKey));
}

/** Conflicts that `after` has and `before` did not: what a change of access adds. */
export function newConflicts<T extends SodRuleLite>(
  before: ReadonlySet<string>,
  after: ReadonlySet<string>,
  rules: readonly T[],
): T[] {
  const existing = new Set(conflictsIn(before, rules).map((r) => r.id));
  return conflictsIn(after, rules).filter((r) => !existing.has(r.id));
}

/** Shortest reason accepted for a conflict: enough to name the control that covers it. */
export const MIN_REASON_LENGTH = 10;

export type Verdict = { ok: true; accepted: SodRuleLite[] } | { ok: false; message: string };

/**
 * Whether a change that adds `conflicts` may go ahead. Warn rules need a written reason; block
 * rules are refused unless the actor has full access and gives a reason. `who` names the person or
 * role, e.g. "Sara (Accountant in Manar Scaffolding)".
 */
export function assignmentVerdict(
  conflicts: readonly SodRuleLite[],
  options: { who: string; reason: string | null | undefined; fullAccess: boolean },
): Verdict {
  if (conflicts.length === 0) return { ok: true, accepted: [] };
  const names = conflicts.map((c) => `“${c.name}”`).join(", ");
  const blocking = conflicts.filter((c) => c.action === "BLOCK");
  if (blocking.length > 0 && !options.fullAccess) {
    return {
      ok: false,
      message: `This gives ${options.who} rights that must be kept apart: ${blocking.map((c) => `“${c.name}”`).join(", ")}. Choose another role, or ask a system administrator to accept it with a reason.`,
    };
  }
  const reason = options.reason?.trim() ?? "";
  if (reason.length < MIN_REASON_LENGTH) {
    return {
      ok: false,
      message: `This gives ${options.who} conflicting rights: ${names}. To go ahead, write in “Reason for accepting a conflict” which control covers it (for example a second person reviews every payment), then save again.`,
    };
  }
  return { ok: true, accepted: [...conflicts] };
}
