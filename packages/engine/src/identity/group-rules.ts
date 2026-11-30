/**
 * Which role a person's provider groups give them. The provider is
 * authoritative for people in a mapped group; a role an administrator
 * gave by hand is only replaced when a mapped group says otherwise, and
 * is never taken away when the person is in no mapped group.
 */
export interface GroupMapping {
  id: string;
  groupValue: string;
  label: string;
  roleId: string;
  priority: number;
}

const norm = (value: string) => value.trim().toLowerCase();

/** Highest priority among the person's groups (ties: value order). */
export function chooseMapping<T extends GroupMapping>(
  mappings: readonly T[], groups: readonly string[]): T | null {
  const held = new Set(groups.map(norm));
  const matching = mappings.filter((m) => held.has(norm(m.groupValue)));
  matching.sort((a, b) => b.priority - a.priority ||
    a.groupValue.localeCompare(b.groupValue));
  return matching[0] ?? null;
}

export type GroupDecision<T extends GroupMapping = GroupMapping> =
  | { kind: "none" }
  /** Give the mapped role and remember it came from the group. */
  | { kind: "grant"; mapping: T }
  /** The role came from a group the person left: take it away. */
  | { kind: "revoke"; toRoleId: string | null }
  /** An administrator changed the role since: forget the origin only. */
  | { kind: "forget" };

export interface GroupState<T extends GroupMapping> {
  chosen: T | null;
  /** The person's current role in the company, or null. */
  membershipRoleId: string | null;
  /** The role the groups gave last time, if any. */
  grantedRoleId: string | null;
  /** The no-rights role to fall back to; null ends the access. */
  fallbackRoleId: string | null;
  /** The provider left the groups out: nothing is granted. */
  overage: boolean;
}

export function decideGroupRole<T extends GroupMapping>(
  state: GroupState<T>): GroupDecision<T> {
  const chosen = state.overage ? null : state.chosen;
  if (chosen) {
    const recorded = state.grantedRoleId === null ||
      state.grantedRoleId === chosen.roleId;
    if (state.membershipRoleId === chosen.roleId && recorded) {
      return { kind: "none" };
    }
    return { kind: "grant", mapping: chosen };
  }
  if (!state.grantedRoleId) return { kind: "none" };
  if (state.membershipRoleId !== state.grantedRoleId) {
    return { kind: "forget" };
  }
  return { kind: "revoke", toRoleId: state.fallbackRoleId };
}
