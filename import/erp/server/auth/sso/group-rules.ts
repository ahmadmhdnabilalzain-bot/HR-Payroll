/**
 * Which role a person's provider groups give them in the provider's company (SS-5). Pure and unit-tested
 * (group-rules.test.ts). The provider is authoritative for people in a mapped group; a role an
 * administrator gave by hand is only replaced when a mapped group says otherwise, and is never taken away
 * when the person is in no mapped group.
 */

export type GroupMapping = { id: string; groupValue: string; label: string; roleId: string; priority: number };

const norm = (value: string) => value.trim().toLowerCase();

/** The mapping of the highest priority among the person's groups (ties: the group value in alphabetical order). */
export function chooseMapping<T extends GroupMapping>(mappings: readonly T[], groups: readonly string[]): T | null {
  const held = new Set(groups.map(norm));
  const matching = mappings.filter((m) => held.has(norm(m.groupValue)));
  matching.sort((a, b) => b.priority - a.priority || a.groupValue.localeCompare(b.groupValue));
  return matching[0] ?? null;
}

export type GroupDecision<T extends GroupMapping = GroupMapping> =
  | { kind: "none" }
  /** Give the mapped role (creating the company access when the person has none) and remember it came from the group. */
  | { kind: "grant"; mapping: T }
  /** The role came from a group the person has left: take it away (to the no-rights role, or end the access). */
  | { kind: "revoke"; toRoleId: string | null }
  /** An administrator changed the role by hand since the group gave it: only forget that it came from a group. */
  | { kind: "forget" };

export type GroupState<T extends GroupMapping> = {
  chosen: T | null;
  /** The person's current role in the company, or null without access there. */
  membershipRoleId: string | null;
  /** The role the groups gave last time, if any. */
  grantedRoleId: string | null;
  /** The role without rights to fall back to; null ends the company access instead. */
  fallbackRoleId: string | null;
  /** The provider left the groups out (too many): nothing is granted on unknown groups. */
  overage: boolean;
};

export function decideGroupRole<T extends GroupMapping>(state: GroupState<T>): GroupDecision<T> {
  const chosen = state.overage ? null : state.chosen;
  if (chosen) {
    // Already holds it (given by hand, or by this group): nothing changes. A stale group record is renewed.
    const recorded = state.grantedRoleId === null || state.grantedRoleId === chosen.roleId;
    if (state.membershipRoleId === chosen.roleId && recorded) return { kind: "none" };
    return { kind: "grant", mapping: chosen };
  }
  if (!state.grantedRoleId) return { kind: "none" };
  if (state.membershipRoleId !== state.grantedRoleId) return { kind: "forget" };
  return { kind: "revoke", toRoleId: state.fallbackRoleId };
}
